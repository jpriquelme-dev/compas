import type { Metadata } from "next"
import { CalibrationScreen } from "@/components/calibration-screen"

export const metadata: Metadata = {
  title: "Calibración",
}

export default function Page() {
  return <CalibrationScreen />
}
