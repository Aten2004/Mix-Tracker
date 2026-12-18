'use client';

import React, { useState } from 'react';
import { X, Settings, Sparkles, DollarSign, Percent, Tag, CalendarRange } from 'lucide-react';
import {
  BillingUnit,
  NamingMode,
  ScheduleMode,
  WorkspaceConfig
} from '@/lib/parser';

interface WorkspaceConfigModalProps {
  mode: 'create' | 'edit';
  initialConfig: WorkspaceConfig;
  existingNames: string[];
  onClose: () => void;
  onSave: (config: WorkspaceConfig, previousName?: string) => Promise<void> | void;
}

export default function WorkspaceConfigModal({
  mode,
  initialConfig,
  existingNames,
  onClose,
  onSave
}: WorkspaceConfigModalProps) {
  const [name, setName] = useState(initialConfig.name);
  const [billingUnit, setBillingUnit] = useState<BillingUnit>(initialConfig.billing_unit);
  const [ratePerUnit, setRatePerUnit] = useState<string>(String(initialConfig.rate_per_unit));
  const [taxRate, setTaxRate] = useState<string>(String(initialConfig.tax_rate));
  const [namingMode, setNamingMode] = useState<NamingMode>(initialConfig.naming_mode);
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>(initialConfig.schedule_mode);
  const [monthlyTarget, setMonthlyTarget] = useState<string>(String(initialConfig.monthly_target));
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const parsedRate = Math.max(0, parseFloat(ratePerUnit) || 0);
  const parsedTax = Math.min(100, Math.max(0, parseFloat(taxRate) || 0));
  const parsedTarget = Math.max(0, parseFloat(monthlyTarget) || 0);
  const netPerUnit = parsedRate * (1 - parsedTax / 100);
  const unitLabel = billingUnit === 'episode' ? 'ตอน' : 'นาที';

  const applyPreset = (preset: 'series' | 'anime') => {
    if (preset === 'series') {
      setBillingUnit('minute');
      setRatePerUnit('15');
      setTaxRate('3');
      setNamingMode('code');
      setScheduleMode('fixed');
      setMonthlyTarget('14700');
    } else {
      setBillingUnit('episode');
      setRatePerUnit('500');
      setTaxRate('0');
      setNamingMode('title');
      setScheduleMode('flexible');
      setMonthlyTarget('15000');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setErrorMsg('กรุณากรอกชื่อทีม / Workspace');
      return;
    }
    const isDuplicate = existingNames.some(
      n => n.toLowerCase() === trimmed.toLowerCase() && (mode === 'create' || n !== initialConfig.name)
    );
    if (isDuplicate) {
      setErrorMsg(`มีทีมชื่อ "${trimmed}" อยู่ในระบบแล้ว`);
      return;
    }

    setErrorMsg('');
    setSaving(true);
    try {
      await onSave(
        {
          ...initialConfig,
          name: trimmed,
          billing_unit: billingUnit,
          rate_per_unit: parsedRate,
          tax_rate: parsedTax,
          naming_mode: namingMode,
          schedule_mode: scheduleMode,
          monthly_target: parsedTarget
        },
        mode === 'edit' ? initialConfig.name : undefined
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <form
        onSubmit={handleSubmit}
        className="bg-[#12141a] border border-red-500/40 rounded-2xl p-5 max-w-md w-full space-y-4 shadow-2xl max-h-[90vh] flex flex-col"
      >
        <div className="flex justify-between items-center border-b border-[#262933] pb-2.5 shrink-0">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Settings size={16} className="text-red-500" />
            <span>{mode === 'create' ? 'สร้างทีมใหม่ & ตั้งค่าเรทเงิน' : `ตั้งค่าทีม "${initialConfig.name}"`}</span>
          </h4>
          <button
            type="button"
            onClick={onClose}
            className="text-[#8e94a4] hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-3.5 text-xs overflow-y-auto flex-1 pr-1">
          {mode === 'create' && (
            <div className="space-y-1.5">
              <span className="text-[11px] text-[#8e94a4] font-semibold flex items-center gap-1">
                <Sparkles size={12} className="text-red-400" /> เลือกรูปแบบด่วน (ปรับแต่งเพิ่มด้านล่างได้):
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => applyPreset('series')}
                  className={`p-2.5 rounded-xl border text-left transition ${
                    billingUnit === 'minute' && namingMode === 'code'
                      ? 'bg-red-950/40 border-red-500/60 text-white'
                      : 'bg-[#181a22] border-[#262933] text-[#a0a6b5] hover:text-white'
                  }`}
                >
                  <div className="font-bold">ซีรีส์จีน (DW/GS)</div>
                  <div className="text-[10px] text-[#8e94a4] mt-0.5">15 บ./นาที • หัก 3%</div>
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('anime')}
                  className={`p-2.5 rounded-xl border text-left transition ${
                    billingUnit === 'episode' && namingMode === 'title'
                      ? 'bg-red-950/40 border-red-500/60 text-white'
                      : 'bg-[#181a22] border-[#262933] text-[#a0a6b5] hover:text-white'
                  }`}
                >
                  <div className="font-bold">อนิเมะรายตอน</div>
                  <div className="text-[10px] text-[#8e94a4] mt-0.5">500 บ./ตอน • ไม่หักภาษี</div>
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="text-[#8e94a4] block mb-1 font-semibold">ชื่อทีม / Workspace</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="เช่น อนิเมะพี่มิ้งค์, ทีมซีรีส์เกาหลี"
              className="w-full bg-[#0a0b0e] border border-[#262933] rounded-xl px-3 py-2.5 text-xs text-white focus:border-red-500 focus:outline-none font-bold"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[#8e94a4] block mb-1 font-semibold">หน่วยคิดเงิน</label>
              <div className="flex bg-[#0a0b0e] p-1 rounded-xl border border-[#262933]">
                <button
                  type="button"
                  onClick={() => setBillingUnit('minute')}
                  className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold transition ${
                    billingUnit === 'minute' ? 'bg-red-600 text-white' : 'text-[#8e94a4] hover:text-white'
                  }`}
                >
                  ต่อนาที
                </button>
                <button
                  type="button"
                  onClick={() => setBillingUnit('episode')}
                  className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold transition ${
                    billingUnit === 'episode' ? 'bg-red-600 text-white' : 'text-[#8e94a4] hover:text-white'
                  }`}
                >
                  ต่อตอน
                </button>
              </div>
            </div>

            <div>
              <label className="text-[#8e94a4] block mb-1 font-semibold flex items-center gap-1">
                <DollarSign size={12} className="text-red-400" /> เรทเงิน (บาท/{unitLabel})
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={ratePerUnit}
                onChange={(e) => setRatePerUnit(e.target.value)}
                className="w-full bg-[#0a0b0e] border border-[#262933] rounded-xl px-3 py-2 text-xs text-white font-mono font-bold focus:border-red-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[#8e94a4] block mb-1 font-semibold flex items-center gap-1">
                <Percent size={12} className="text-amber-400" /> หักภาษี ณ ที่จ่าย (%)
              </label>
              <input
                type="number"
                step="any"
                min="0"
                max="100"
                value={taxRate}
                onChange={(e) => setTaxRate(e.target.value)}
                className="w-full bg-[#0a0b0e] border border-[#262933] rounded-xl px-3 py-2 text-xs text-white font-mono font-bold focus:border-red-500 focus:outline-none"
              />
              <div className="flex gap-1 mt-1.5">
                {[
                  { label: '0% ไม่หัก', val: '0' },
                  { label: '3%', val: '3' },
                  { label: '5%', val: '5' }
                ].map(opt => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setTaxRate(opt.val)}
                    className={`flex-1 py-1 rounded-lg border text-[10px] font-bold transition ${
                      Number(taxRate) === Number(opt.val)
                        ? 'bg-red-950/50 border-red-500/60 text-red-300'
                        : 'bg-[#181a22] border-[#262933] text-[#8e94a4] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[#8e94a4] block mb-1 font-semibold">เป้าหมายสุทธิต่อเดือน (฿)</label>
              <input
                type="number"
                min="0"
                value={monthlyTarget}
                onChange={(e) => setMonthlyTarget(e.target.value)}
                className="w-full bg-[#0a0b0e] border border-[#262933] rounded-xl px-3 py-2 text-xs text-white font-mono font-bold focus:border-red-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[#8e94a4] block font-semibold flex items-center gap-1">
              <Tag size={12} className="text-cyan-400" /> รูปแบบชื่อเรื่อง / รหัสงาน
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setNamingMode('code')}
                className={`p-2 rounded-xl border text-left transition ${
                  namingMode === 'code'
                    ? 'bg-[#1c1f28] border-red-500/60 text-white'
                    : 'bg-[#0a0b0e] border-[#262933] text-[#8e94a4] hover:text-white'
                }`}
              >
                <div className="font-bold text-[11px]">รหัสค่ายนำหน้า</div>
                <div className="text-[10px] text-[#6b7280]">เช่น DW335, GS273</div>
              </button>
              <button
                type="button"
                onClick={() => setNamingMode('title')}
                className={`p-2 rounded-xl border text-left transition ${
                  namingMode === 'title'
                    ? 'bg-[#1c1f28] border-red-500/60 text-white'
                    : 'bg-[#0a0b0e] border-[#262933] text-[#8e94a4] hover:text-white'
                }`}
              >
                <div className="font-bold text-[11px]">ชื่อเรื่องอิสระ</div>
                <div className="text-[10px] text-[#6b7280]">เช่น คัมภีร์วิถีเซียน</div>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[#8e94a4] block font-semibold flex items-center gap-1">
              <CalendarRange size={12} className="text-emerald-400" /> รูปแบบตารางวันทำงาน / เดดไลน์
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setScheduleMode('fixed')}
                className={`p-2 rounded-xl border text-left transition ${
                  scheduleMode === 'fixed'
                    ? 'bg-[#1c1f28] border-red-500/60 text-white'
                    : 'bg-[#0a0b0e] border-[#262933] text-[#8e94a4] hover:text-white'
                }`}
              >
                <div className="font-bold text-[11px]">5 ช่องมาตรฐาน</div>
                <div className="text-[10px] text-[#6b7280]">เกลา/พากย์/มิกซ์/ซับ/เดดไลน์</div>
              </button>
              <button
                type="button"
                onClick={() => setScheduleMode('flexible')}
                className={`p-2 rounded-xl border text-left transition ${
                  scheduleMode === 'flexible'
                    ? 'bg-[#1c1f28] border-red-500/60 text-white'
                    : 'bg-[#0a0b0e] border-[#262933] text-[#8e94a4] hover:text-white'
                }`}
              >
                <div className="font-bold text-[11px]">ช่วงหลายวัน / ยืดหยุ่น</div>
                <div className="text-[10px] text-[#6b7280]">แกะข้อความแชท &amp; เพิ่มขั้นเอง</div>
              </button>
            </div>
          </div>

          {/* Live Preview Strip */}
          <div className="bg-[#0a0b0e] border border-[#262933] rounded-xl px-3 py-2.5 flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#8e94a4]">ตัวอย่างเรทรับสุทธิ:</span>
            <span className="text-xs font-mono font-bold text-emerald-400">
              ฿{netPerUnit.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} / {unitLabel}{' '}
              <span className="text-[10px] text-[#8e94a4] font-normal">
                ({parsedTax > 0 ? `หักภาษี ${parsedTax}%` : 'ไม่หักภาษี'})
              </span>
            </span>
          </div>

          {errorMsg && (
            <div className="text-[11px] text-red-400 bg-red-950/30 border border-red-900/50 rounded-xl px-3 py-2 font-medium">
              {errorMsg}
            </div>
          )}
        </div>

        <div className="flex gap-2 pt-2 border-t border-[#262933] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 bg-[#1c1f28] hover:bg-[#262a36] text-[#8e94a4] hover:text-white font-bold py-2.5 rounded-xl text-xs transition"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 bg-red-600 hover:bg-red-500 text-white font-bold py-2.5 rounded-xl text-xs transition shadow-md disabled:opacity-50"
          >
            {saving ? 'กำลังบันทึก...' : mode === 'create' ? 'สร้างทีม' : 'บันทึกการตั้งค่า'}
          </button>
        </div>
      </form>
    </div>
  );
}
