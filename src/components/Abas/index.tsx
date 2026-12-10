import { useRef, useState } from "react";
import { Animated, View } from "react-native";
import PagerView from "react-native-pager-view";
import { cores } from "@/components/quiz-ui";
import TabBar from "@/components/TabBar";
import Inicio from "@/screens/Inicio";
import Pacientes from "@/screens/Pacientes";
import Ajustes from "@/screens/Ajustes";

const ABAS = ["home", "pacientes", "configuracoes"] as const;

export default function Abas({ inicial = 0 }: { inicial?: number }) {
  const pager = useRef<PagerView>(null);
  const [pagina, setPagina] = useState(inicial);
  const posicao = useRef(new Animated.Value(inicial)).current;

  return (
    <View style={{ flex: 1, backgroundColor: cores.fundo }}>
      <PagerView
        ref={pager}
        style={{ flex: 1, backgroundColor: cores.fundo }}
        initialPage={inicial}
        offscreenPageLimit={2}
        onPageScroll={(e) => {
          const { position, offset } = e.nativeEvent;
          posicao.setValue(position + offset);
        }}
        onPageSelected={(e) => setPagina(e.nativeEvent.position)}
      >
        <View key="0" style={{ flex: 1 }}>
          <Inicio />
        </View>
        <View key="1" style={{ flex: 1 }}>
          <Pacientes />
        </View>
        <View key="2" style={{ flex: 1 }}>
          <Ajustes />
        </View>
      </PagerView>

      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}>
        <TabBar
          activeTab={ABAS[pagina]}
          posicao={posicao}
          onChange={(i: number) => pager.current?.setPage(i)}
        />
      </View>
    </View>
  );
}