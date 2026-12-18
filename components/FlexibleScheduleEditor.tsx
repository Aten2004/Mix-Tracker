'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  ScheduleStep,
  ScheduleStepKind,
  expandDateRange,
  formatStepDateRange
} from '@/lib/parser';

interface FlexibleScheduleEditorProps {
  steps: ScheduleStep[];
  onChange: (steps: ScheduleStep[]) => void;
  referenceMonth?: string;
}

export default function FlexibleScheduleEditor({
  steps,
  onChange,
  referenceMonth
}: FlexibleScheduleEditorProps) {
  const getDefaultNewDate = () => {
    const allDates = steps.flatMap(s => s.dates || []).filter(Boolean).sort();
    if (allDates.length > 0) {
      const last = allDates[allDates.length - 1];
      const dt = new Date(`${last}T00:00:00Z`);
      if (!isNaN(dt.getTime())) {
        dt.setUTCDate(dt.getUTCDate() + 1);
        return dt.toISOString().split('T')[0];
      }
    }
    if (referenceMonth && /^\d{4}-\d{2}$/.test(referenceMonth)) {
      return `${referenceMonth}-01`;
    }
    return new Date().toISOString().split('T')[0];
  };

  const handleAddStep = () => {
    const nextDate = getDefaultNewDate();
    onChange([
      ...steps,
      {
        label: steps.length === 0 ? 'มิกซ์' : 'ขั้นตอนใหม่',
        dates: [nextDate],
        kind: steps.length === 0 ? 'mix' : 'normal'
      }
    ]);
  };

  const updateStep = (index: number, patch: Partial<ScheduleStep>) => {
    onChange(steps.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  };

  const updateStepRange = (index: number, startIso: string, endIso: string) => {
    const s = startIso || endIso;
    const e = endIso && endIso >= s ? endIso : s;
    const expanded = expandDateRange(s, e);
    updateStep(index, { dates: expanded });
  };

  const removeStep = (index: number) => {
    onChange(steps.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-[#8e94a4]">
          ขั้นตอน &amp; ช่วงวันทำงาน ({steps.length} ขั้น)
        </span>
        <button
          type="button"
          onClick={handleAddStep}
          className="text-[11px] bg-[#1c1f28] hover:bg-[#262a36] text-red-300 border border-red-500/30 px-2.5 py-1 rounded-lg font-bold inline-flex items-center gap-1 transition"
        >
          <Plus size={12} /> เพิ่มขั้นตอน
        </button>
      </div>

      {steps.length === 0 ? (
        <div className="text-[11px] text-[#555a66] bg-[#0a0b0e] border border-dashed border-[#262933] rounded-xl p-3 text-center">
          ยังไม่มีขั้นตอน (กด &quot;เพิ่มขั้นตอน&quot; หรือวางข้อความแชทเพื่อแกะอัตโนมัติ)
        </div>
      ) : (
        <div className="space-y-2">
          {steps.map((step, idx) => {
            const sorted = [...(step.dates || [])].sort();
            const startDate = sorted[0] || '';
            const endDate = sorted[sorted.length - 1] || startDate;
            const kind: ScheduleStepKind = step.kind || 'normal';

            return (
              <div
                key={idx}
                className={`bg-[#0a0b0e] border rounded-xl p-2.5 space-y-2 ${
                  kind === 'mix'
                    ? 'border-red-500/50'
                    : kind === 'deadline'
                      ? 'border-amber-500/45'
                      : 'border-[#262933]'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={step.label}
                    onChange={(e) => updateStep(idx, { label: e.target.value })}
                    placeholder="ชื่อขั้นตอน เช่น พากย์, มิกซ์, QC"
                    className="flex-1 min-w-0 bg-[#12141a] border border-[#262933] rounded-lg px-2.5 py-1.5 text-xs text-white focus:border-red-500 focus:outline-none font-semibold"
                  />
                  <select
                    value={kind}
                    onChange={(e) => updateStep(idx, { kind: e.target.value as ScheduleStepKind })}
                    className="bg-[#12141a] border border-[#262933] rounded-lg px-2 py-1.5 text-[11px] text-white focus:border-red-500 focus:outline-none font-bold"
                  >
                    <option value="normal">ปกติ</option>
                    <option value="mix">วันมิกซ์</option>
                    <option value="deadline">เดดไลน์/ส่ง</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => removeStep(idx)}
                    className="p-1.5 text-[#555a66] hover:text-red-400 transition shrink-0"
                    title="ลบขั้นตอนนี้"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 items-center">
                  <div>
                    <label className="text-[10px] text-[#6b7280] block mb-0.5">วันเริ่ม</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => updateStepRange(idx, e.target.value, endDate)}
                      className="w-full bg-[#12141a] border border-[#262933] rounded-lg px-2 py-1 text-[11px] text-white font-mono focus:border-red-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[#6b7280] block mb-0.5">
                      ถึงวันที่ <span className="text-[#8e94a4]">({formatStepDateRange(step.dates, true)})</span>
                    </label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => updateStepRange(idx, startDate, e.target.value)}
                      className="w-full bg-[#12141a] border border-[#262933] rounded-lg px-2 py-1 text-[11px] text-white font-mono focus:border-red-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
