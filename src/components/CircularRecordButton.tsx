import Icon from "@expo/vector-icons/Ionicons";
import { useEffect } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from "react-native-reanimated";

interface CircularRecordButtonProps {
  isRecording: boolean;
  isCollecting: boolean;
  onPress: () => void;
  disabled?: boolean;
}

export function CircularRecordButton({
  isRecording,
  isCollecting,
  onPress,
  disabled = false,
}: CircularRecordButtonProps) {
  const scale = useSharedValue(1);
  const pulse = useSharedValue(0);
  const rotation = useSharedValue(0);
  const micScale = useSharedValue(1);

  useEffect(() => {
    if (isRecording && !isCollecting) {
      pulse.value = withRepeat(
        withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
        -1,
        true,
      );
      rotation.value = withRepeat(
        withTiming(1, { duration: 2000, easing: Easing.linear }),
        -1,
        false,
      );
      micScale.value = withRepeat(
        withTiming(1.15, { duration: 500, easing: Easing.inOut(Easing.ease) }),
        -1,
        true,
      );
    } else {
      pulse.value = withTiming(0, { duration: 300 });
      rotation.value = withTiming(0, { duration: 300 });
      micScale.value = withTiming(1, { duration: 300 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRecording, isCollecting]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(pulse.value, [0, 1], [1, 1.35]) }],
    opacity: interpolate(pulse.value, [0, 1], [0.4, 0]),
  }));

  const micAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: micScale.value }],
  }));

  const loaderStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value * 360}deg` }],
  }));

  const handlePressIn = () => {
    if (!disabled && !isCollecting) {
      // eslint-disable-next-line react-hooks/immutability
      scale.value = withSpring(0.9, { damping: 15, stiffness: 150 });
    }
  };

  const handlePressOut = () => {
    if (!disabled && !isCollecting) {
      // eslint-disable-next-line react-hooks/immutability
      scale.value = withSpring(1, { damping: 15, stiffness: 150 });
    }
  };

  const buttonColor = isRecording ? "#EF4444" : "#208AEF";
  const iconColor = "#FFFFFF";

  return (
    <View style={styles.container} pointerEvents="box-none">
      {isRecording && !isCollecting && (
        <Animated.View style={[styles.pulseRing, pulseStyle]} />
      )}
      <Animated.View
        style={[styles.button, animatedStyle, { backgroundColor: buttonColor }]}
      >
        <TouchableOpacity
          style={styles.buttonInner}
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          disabled={disabled}
          activeOpacity={0.8}
        >
          {isCollecting ? (
            <Animated.View style={[styles.loaderWrapper, loaderStyle]}>
              <Icon name="refresh" size={28} color={iconColor} />
            </Animated.View>
          ) : isRecording ? (
            <Animated.View style={micAnimatedStyle}>
              <Icon name="mic" size={36} color={iconColor} />
            </Animated.View>
          ) : (
            <Icon name="mic-outline" size={36} color={iconColor} />
          )}
        </TouchableOpacity>
      </Animated.View>
      {isRecording && !isCollecting && (
        <Animated.View style={[styles.pulseRing, pulseStyle]} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    width: 160,
    height: 160,
  },
  pulseRing: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 80,
    borderWidth: 2,
    borderColor: "#EF4444",
  },
  button: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  buttonInner: {
    width: "100%",
    height: "100%",
    borderRadius: 60,
    alignItems: "center",
    justifyContent: "center",
  },
  loaderWrapper: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
});
