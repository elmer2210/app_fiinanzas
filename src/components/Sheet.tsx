import { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useTheme } from "../theme/ThemeContext";

interface Props {
  visible: boolean;
  title: string;
  onClose: () => void;
  /** Acción del botón derecho; si se omite, el botón cierra la hoja. */
  onDone?: () => void;
  doneLabel?: string;
  /** Atenúa y bloquea "Guardar" mientras el formulario esté incompleto. */
  doneDeshabilitado?: boolean;
  children: ReactNode;
}

/**
 * Hoja modal iOS del prototipo: se desliza desde abajo, con asa,
 * "Cancelar" a la izquierda y "Guardar/Listo" a la derecha.
 * TODO formulario de la app se abre dentro de un Sheet.
 */
export function Sheet({
  visible,
  title,
  onClose,
  onDone,
  doneLabel = "Listo",
  doneDeshabilitado,
  children,
}: Props) {
  const { C } = useTheme();
  // 90% del alto de la pantalla, como el prototipo: Ajustes es una hoja larga.
  const maxAlto = useWindowDimensions().height * 0.9;
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      {/* Fondo oscurecido del prototipo (rgba(0,0,0,0.35)); tocar fuera cierra. */}
      <View className="flex-1 justify-end" style={{ backgroundColor: "rgba(0,0,0,0.35)" }}>
        <Pressable className="flex-1" onPress={onClose} />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View
            className="rounded-t-2xl overflow-hidden"
            style={{ backgroundColor: C.bg, maxHeight: maxAlto }}
          >
            <View className="items-center pt-2 pb-1">
              <View
                className="w-9 h-1 rounded-full"
                style={{ backgroundColor: C.separator }}
              />
            </View>
            <View
              className="flex-row items-center justify-between px-4 py-2 border-b"
              style={{ borderBottomColor: C.separator }}
            >
              <Pressable onPress={onClose}>
                <Text className="text-base" style={{ color: C.blue }}>
                  Cancelar
                </Text>
              </Pressable>
              <Text className="text-sm font-semibold" style={{ color: C.text }}>
                {title}
              </Text>
              <Pressable onPress={onDone ?? onClose} disabled={doneDeshabilitado}>
                <Text
                  className="text-base font-semibold"
                  style={{ color: C.blue, opacity: doneDeshabilitado ? 0.4 : 1 }}
                >
                  {doneLabel}
                </Text>
              </Pressable>
            </View>
            <ScrollView
              className="px-4 pt-4"
              contentContainerClassName="pb-10"
              keyboardShouldPersistTaps="handled"
            >
              {children}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
