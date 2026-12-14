"use client"

import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { APPROVED_OPS, type ApprovedOpsId } from "@/lib/seasons"

type ApprovedOpsSelectProps = {
  value: ApprovedOpsId
  onValueChange: (value: ApprovedOpsId) => void
  id?: string
}

export function ApprovedOpsSelect({ value, onValueChange, id = "approved_ops" }: ApprovedOpsSelectProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>Approved Ops</Label>
      <Select value={value} onValueChange={(v) => onValueChange(v as ApprovedOpsId)}>
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {APPROVED_OPS.map((ao) => (
            <SelectItem key={ao.id} value={ao.id}>
              {ao.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
