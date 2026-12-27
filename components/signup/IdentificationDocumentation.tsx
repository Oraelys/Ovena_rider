import React, { useState, forwardRef, useImperativeHandle } from "react";
import {
  ScrollView, StyleSheet, View, Text,
  KeyboardAvoidingView, TouchableWithoutFeedback,
  Keyboard, Platform,
} from "react-native";
import FormInput, { validateField } from "../FormInput";
import SelectField from "../SelectField";
import { useTheme } from "../../context/ThemeContext";

export interface DocInfo {
  drivers_license: string; // license NUMBER (text), no longer a photo URI
  nin: string;
  bvn: string;
  vehicleType: string;
  vehicleMake: string;
  plateNumber: string;
  guarantorName: string;
  guarantorPhone: string;
  guarantorTwoName: string;
  guarantorTwoPhone: string;
}

export const DEFAULT_DOC_INFO: DocInfo = {
  drivers_license: "",
  nin: "",
  bvn: "",
  vehicleType: "",
  vehicleMake: "",
  plateNumber: "",
  guarantorName: "",
  guarantorPhone: "",
  guarantorTwoName: "",
  guarantorTwoPhone: "",
};

type ErrorMap = Record<string, string>;

export function validateDocInfo(d: DocInfo): ErrorMap {
  return {
    // Required text. Add a minLength / format check here if you want to be
    // stricter about the license number.
    drivers_license:   validateField(d.drivers_license, "Driver's license number", "text", false, undefined, 20),
    nin:               validateField(d.nin, "NIN", "number", false, 11, 11),
    bvn:               validateField(d.bvn, "BVN", "number", true, 11, 11),
    vehicleType:       d.vehicleType ? "" : "Please select a vehicle type.",
    vehicleMake:       validateField(d.vehicleMake, "Vehicle Make", "text"),
    plateNumber:       validateField(d.plateNumber, "Plate Number", "text"),
    guarantorName:     validateField(d.guarantorName, "Guarantor One Name", "name"),
    guarantorPhone:    validateField(d.guarantorPhone, "Guarantor One Phone", "phone"),
    guarantorTwoName:  validateField(d.guarantorTwoName, "Guarantor Two Name", "name"),
    guarantorTwoPhone: validateField(d.guarantorTwoPhone, "Guarantor Two Phone", "phone"),
  };
}

export function isDocInfoValid(errors: ErrorMap): boolean {
  return Object.values(errors).every((e) => !e);
}

export interface DocumentStepRef { triggerValidation: () => boolean; }

interface DocumentStepProps {
  docInfo: DocInfo;
  setDocInfo: (state: DocInfo) => void;
}

const DocumentStep = forwardRef<DocumentStepRef, DocumentStepProps>(
  ({ docInfo, setDocInfo }, ref) => {
    const { colors } = useTheme();
    const [errors, setErrors] = useState<ErrorMap>({});

    useImperativeHandle(ref, () => ({
      triggerValidation: () => {
        const errs = validateDocInfo(docInfo);
        setErrors(errs);
        return isDocInfoValid(errs);
      },
    }));

    const handleChange = (field: keyof DocInfo, value: string) => {
      setDocInfo({ ...docInfo, [field]: value });
      if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
    };

    const icons = { id: "UserIcon", vehicle: "FileDocumentOutline", phone: "PhoneIcon" };

    return (
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: colors.background }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 0}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={{ flex: 1, backgroundColor: colors.background }}>
            <View style={styles.header}>
              <Text style={[styles.headerText, { color: colors.textPrimary }]}>Identification & Documentation</Text>
            </View>

            <ScrollView
              style={[styles.form, { backgroundColor: colors.background }]}
              contentContainerStyle={{ paddingVertical: 20, paddingBottom: 40 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <FormInput
                label="Driver's License Number"
                placeholder="Enter your license number"
                value={docInfo.drivers_license}
                // License numbers are uppercase letters + digits
                onChange={(t) => handleChange("drivers_license", t.toUpperCase())}
                iconName="IdCard"
                type="text"
                maxLength={20}
                error={errors.drivers_license}
              />

              <FormInput
                label="NIN"
                placeholder="11-digit NIN"
                value={docInfo.nin}
                onChange={(t) => handleChange("nin", t)}
                iconName={icons.id}
                type="number"
                maxLength={11}
                error={errors.nin}
              />

              <FormInput
                label="BVN"
                placeholder="11-digit BVN"
                value={docInfo.bvn}
                onChange={(t) => handleChange("bvn", t)}
                iconName={icons.id}
                type="number"
                maxLength={11}
                optional
                error={errors.bvn}
              />

              <SelectField
                label="Vehicle Type"
                options={[
                  { label: "Bike", value: "bike" },
                  { label: "Car",  value: "car"  },
                  { label: "Van",  value: "van"  },
                ]}
                value={docInfo.vehicleType}
                onChange={(v) => {
                  setDocInfo({ ...docInfo, vehicleType: v });
                  setErrors((p) => ({ ...p, vehicleType: "" }));
                }}
                placeholder="Select Vehicle Type"
                error={errors.vehicleType}
              />

              <FormInput
                label="Vehicle Make"
                placeholder="e.g Toyota"
                value={docInfo.vehicleMake}
                onChange={(t) => handleChange("vehicleMake", t)}
                iconName={icons.vehicle}
                type="text"
                error={errors.vehicleMake}
              />

              <FormInput
                label="Plate Number"
                placeholder="e.g ABC-123XY"
                value={docInfo.plateNumber}
                onChange={(t) => handleChange("plateNumber", t)}
                iconName={icons.vehicle}
                type="text"
                maxLength={10}
                error={errors.plateNumber}
              />

              <FormInput
                label="Guarantor One Name"
                value={docInfo.guarantorName}
                onChange={(t) => handleChange("guarantorName", t)}
                iconName="UserIcon"
                type="name"
                error={errors.guarantorName}
              />

              <FormInput
                label="Guarantor One Phone"
                placeholder="e.g 08XXXXXXXXX"
                value={docInfo.guarantorPhone}
                onChange={(t) => handleChange("guarantorPhone", t)}
                iconName={icons.phone}
                type="phone"
                maxLength={15}
                error={errors.guarantorPhone}
              />

              <FormInput
                label="Guarantor Two Name"
                value={docInfo.guarantorTwoName}
                onChange={(t) => handleChange("guarantorTwoName", t)}
                iconName="UserIcon"
                type="name"
                error={errors.guarantorTwoName}
              />

              <FormInput
                label="Guarantor Two Phone"
                placeholder="e.g 08XXXXXXXXX"
                value={docInfo.guarantorTwoPhone}
                onChange={(t) => handleChange("guarantorTwoPhone", t)}
                iconName={icons.phone}
                type="phone"
                maxLength={15}
                error={errors.guarantorTwoPhone}
              />
            </ScrollView>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    );
  }
);

export default DocumentStep;

const styles = StyleSheet.create({
  form: { flex: 1, paddingHorizontal: 20 },
  header: { alignItems: "center", marginBottom: 20, marginTop: 10 },
  headerText: { fontSize: 20, fontWeight: "bold" },
});