import { useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import type { ComponentProps } from "react";
import {
  Alert,
  Animated,
  LayoutChangeEvent,
  PanResponder,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics"

import styles from "./styles";
import { Propiedades } from "./types";

type NomeIcone = ComponentProps<typeof MaterialCommunityIcons>["name"];
type Aba = NonNullable<Propiedades["activeTab"]>;

const MARGEM = 6; // folga da pílula dentro de cada zona
const COR_ATIVA = "#3e6e82";
const COR_INATIVA = "rgba(255, 255, 255, 0.78)";

const abas: {
  chave: Aba;
  rotulo: string;
  icone: NomeIcone;
  iconeAtivo: NomeIcone;
}[] = [
  { chave: "home", rotulo: "Início", icone: "home-outline", iconeAtivo: "home" },
  {
    chave: "pacientes",
    rotulo: "Pacientes",
    icone: "account-group-outline",
    iconeAtivo: "account-group",
  },
  {
    chave: "configuracoes",
    rotulo: "Ajustes",
    icone: "cog-outline",
    iconeAtivo: "cog",
  },
];

// descobre qual aba está sob o dedo, dividindo a barra em partes iguais
const abaNaPosicao = (x: number, inicio: number, largura: number): Aba | null => {
  if (!largura) return null;
  const indice = Math.floor(((x - inicio) / largura) * abas.length);
  const limitado = Math.min(Math.max(indice, 0), abas.length - 1);
  return abas[limitado].chave;
};

const Conteudo = ({
  icone,
  rotulo,
  cor,
}: {
  icone: NomeIcone;
  rotulo: string;
  cor: string;
}) => (
  <View style={styles.conteudoAba}>
    <MaterialCommunityIcons name={icone} size={22} color={cor} />
    <Text style={[styles.rotulo, { color: cor }]}>{rotulo}</Text>
  </View>
);

const TabBar = ({ activeTab = "home", onChange, posicao }: Propiedades) => {
  const insets = useSafeAreaInsets();

  const hoverRef = useRef<Aba | null>(null);
  const containerRef = useRef<ComponentRef<typeof View>>(null);
  const geometria = useRef({ x: 0, largura: 0 });

  const escala = useRef(new Animated.Value(1)).current;
  const [larguraTrilho, setLarguraTrilho] = useState(0);

  const indiceAtivo = abas.findIndex((a) => a.chave === activeTab);
  const posLocal = useRef(new Animated.Value(indiceAtivo)).current;
  const pos = posicao ?? posLocal;

  useEffect(() => {
    if (posicao) return;
    Animated.spring(posLocal, {
      toValue: indiceAtivo,
      damping: 18,
      stiffness: 220,
      mass: 0.9,
      useNativeDriver: true,
    }).start();
  }, [indiceAtivo, posicao, posLocal]);

  const zona = larguraTrilho / abas.length;
  const xPilula = useMemo(
    () =>
      pos.interpolate({
        inputRange: abas.map((_, i) => i),
        outputRange: abas.map((_, i) => i * zona + MARGEM),
        extrapolate: "clamp",
      }),
    [pos, zona]
  );

  const aoMedirTrilho = (e: LayoutChangeEvent) => {
    setLarguraTrilho(e.nativeEvent.layout.width);
  };

  const aoSelecionar = (chave: Aba) => {
    onChange(abas.findIndex((aba) => aba.chave === chave));
  };

  // o PanResponder é criado uma vez, então ele lê a versão mais recente por ref
  const aoSelecionarRef = useRef(aoSelecionar);
  aoSelecionarRef.current = aoSelecionar;

  const atualizarHover = (chave: Aba | null) => {
    if (hoverRef.current === chave) return;
    hoverRef.current = chave;
    if (chave) {
      Haptics.selectionAsync();
      aoSelecionarRef.current(chave);
    }
  };

  // a pílula "cresce" enquanto o dedo segura e volta ao soltar
  const crescer = () =>
    Animated.spring(escala, {
      toValue: 1.06,
      speed: 40,
      bounciness: 8,
      useNativeDriver: true,
    }).start();

  const encolher = () =>
    Animated.spring(escala, {
      toValue: 1,
      speed: 40,
      bounciness: 8,
      useNativeDriver: true,
    }).start();

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,

      onPanResponderGrant: (evt) => {
        crescer();
        const toqueX = evt.nativeEvent.pageX;
        // mede a barra no momento do toque para saber onde ela começa na tela
        containerRef.current?.measureInWindow((posX, _y, largura) => {
          geometria.current = { x: posX, largura };
          atualizarHover(abaNaPosicao(toqueX, posX, largura));
        });
      },

      onPanResponderMove: (_, gesture) => {
        const { x: posX, largura } = geometria.current;
        atualizarHover(abaNaPosicao(gesture.moveX, posX, largura));
      },

      onPanResponderRelease: () => {
        encolher();
        atualizarHover(null);
      },

      onPanResponderTerminate: () => {
        encolher();
        atualizarHover(null);
      },  
    })
  ).current;

  return (
    <View
      ref={containerRef}
      style={[styles.container, { bottom: insets.bottom > 16 ? insets.bottom - 18 : 4 }]} // suport a navegação classica
      {...panResponder.panHandlers}
    >
      <View style={styles.trilho} onLayout={aoMedirTrilho}>
        {/* a pílula única que desliza entre as abas */}
        {larguraTrilho > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.pilula,
              {
                width: zona - MARGEM * 2,
                transform: [{ translateX: xPilula }, { scale: escala }],
              },
            ]}
          />
        )}

        {abas.map((aba, i) => {
          const p = pos.interpolate({
            inputRange: [i - 1, i, i + 1],
            outputRange: [0, 1, 0],
            extrapolate: "clamp",
          });

          return (
            <View
              key={aba.chave}
              style={styles.zona}
              accessible
              accessibilityRole="button"
              accessibilityLabel={aba.rotulo}
              accessibilityState={{ selected: aba.chave === activeTab }}
              accessibilityActions={[{ name: "activate" }]}
              onAccessibilityAction={() => aoSelecionar(aba.chave)}
            >
              <View>
                {/* camada inativa: ícone vazado em branco */}
                <Animated.View
                  style={{
                    opacity: p.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 0],
                    }),
                  }}
                >
                  <Conteudo icone={aba.icone} rotulo={aba.rotulo} cor={COR_INATIVA} />
                </Animated.View>

                {/* camada ativa: ícone cheio em azul, sobre a pílula branca */}
                <Animated.View style={[styles.camadaTopo, { opacity: p }]}>
                  <Conteudo icone={aba.iconeAtivo} rotulo={aba.rotulo} cor={COR_ATIVA} />
                </Animated.View>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};

export default TabBar;