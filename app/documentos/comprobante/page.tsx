import type { Metadata } from "next"
import { ReceiptForm } from "@/components/receipt-form"

export const metadata: Metadata = { title: "Comprobante" }

export default function Page() {
  return <ReceiptForm />
}
