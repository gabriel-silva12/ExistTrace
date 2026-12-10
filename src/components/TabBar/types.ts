import type { Animated } from "react-native";

export type Propiedades = {
  activeTab?: "home" | "pacientes" | "configuracoes";
  onChange: (index: number) => void;
  posicao?: Animated.Value;
};