import { AppleMaps, GoogleMaps } from "expo-maps";
import { Platform, StyleSheet, Text, View } from "react-native";

import Colors from "../constants/colors";

type Props = {
  latitude: number;
  longitude: number;
  heading?: number;
};

export default function DeliveryMap({
  latitude,
  longitude,
  heading = 0,
}: Props) {
  const coordinates = {
    latitude,
    longitude,
  };

  if (Platform.OS === "android") {
    return (
      <GoogleMaps.View
        style={styles.map}
        cameraPosition={{
          coordinates,
          zoom: 16,
        }}
        markers={[
          {
            id: "delivery-driver",
            coordinates,
            title: "Delivery driver",
            snippet: `Heading: ${Math.round(heading)}°`,
            showCallout: true,
          },
        ]}
        properties={{
          isTrafficEnabled: true,
        }}
        uiSettings={{
          compassEnabled: true,
          scrollGesturesEnabled: true,
          zoomGesturesEnabled: true,
          zoomControlsEnabled: true,
        }}
      />
    );
  }

  if (Platform.OS === "ios") {
    return (
      <AppleMaps.View
        style={styles.map}
        cameraPosition={{
          coordinates,
          zoom: 16,
        }}
        markers={[
          {
            id: "delivery-driver",
            coordinates,
            title: "Delivery driver",
            systemImage: "car.fill",
            tintColor: Colors.primary,
          },
        ]}
        properties={{
          isTrafficEnabled: true,
        }}
        uiSettings={{
          compassEnabled: true,
          scaleBarEnabled: true,
        }}
      />
    );
  }

  return (
    <View style={styles.unsupported}>
      <Text style={styles.text}>
        The live map is available in the mobile app.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  map: {
    height: 300,
    width: "100%",
  },
  unsupported: {
    height: 270,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.surface,
    padding: 20,
  },
  text: {
    color: Colors.textSecondary,
    textAlign: "center",
    fontSize: 13,
  },
});