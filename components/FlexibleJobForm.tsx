'use client';

import React, { useState, useMemo } from 'react';
import { Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import {
  JobItem,
  ScheduleStep,
  WorkspaceConfig,
  deriveLegacyDatesFromSteps,
  normalizeHttpUrl,
  parseEpisodeList,
  parseFlexibleChatSchedule
} from '@/lib/parser';
import FlexibleScheduleEditor from './FlexibleScheduleEditor';

interface FlexibleJobFormProps {
  workspace: WorkspaceConfig;
  existingTitles: string[];
  addJobTargetStatus: 'pending' | 'billed';
  onChangeTargetStatus: (status: 'pending' | 'billed') => void;
  onSubmitJobs: (jobs: Omit<JobItem, 'id'>[]) => Promise<boolean>;
  defaultMonth: string;
}

export default function FlexibleJobForm({
  workspace,
  existingTitles,
  addJobTargetStatus,
  onChangeTargetStatus,
  onSubmitJobs,
  defaultMonth
}: FlexibleJobFormProps) {
  const [chatPaste, setChatPaste] = useState('');
  const [showChatHelper, setShowChatHelper] = useState(true);
  const [refMonth, setRefMonth] = useState(defaultMonth);
  const [title, setTitle] = useState('');
  const [episodeInput, setEpisodeInput] = useState('');
  const [minutesInput, setMinutesInput] = useState('');
  const [driveUrl, setDriveUrl] = useState('');
  const [driveUrlMix, setDriveUrlMix] = useState('');
  const [steps, setSteps] = useState<ScheduleStep[]>([]);
  const [parseFeedback, setParseFeedback] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isEpisodeMode = workspace.billing_unit === 'episode';
  const parsedEpisodes = useMemo(() => parseEpisodeList(episodeInput), [episodeInput]);
  const itemCount = parsedEpisodes.length > 0 ? parsedEpisodes.length : (isEpisodeMode ? 0 : 1);
  const estTotalMoney = isEpisodeMode
    ? itemCount * workspace.rate_per_unit
    : (parseFloat(minutesInput) || 0) * workspace.rate_per_unit * itemCount;

  const handleParseChat = () => {
    if (!chatPaste.trim()) return;
    const [yStr, mStr] = (refMonth || defaultMonth).split('-');
    const year = parseInt(yStr, 10) || new Date().getFullYear();
    const month = parseInt(mStr, 10) || new Date().getMonth() + 1;

    const parsed = parseFlexibleChatSchedule(chatPaste, year, month);
    if (parsed.title) setTitle(parsed.title);
    if (parsed.episodeExpr) setEpisodeInput(parsed.episodeExpr);
    if (parsed.drive_url) setDriveUrl(parsed.drive_url);
    if (parsed.drive_url_mix) setDriveUrlMix(parsed.drive_url_mix);
    if (parsed.steps.length > 0) setSteps(parsed.steps);

    setParseFeedback(
      `แกะข้อมูลได้: ${parsed.title || '(กรอกชื่อเรื่องเอง)'} • ${
        parsed.episodes.length > 0 ? `${parsed.episodes.length} ตอน` : 'ยังไม่พบเลขตอน'
      } • ${parsed.steps.length} ขั้นตอน`
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setParseFeedback('กรุณากรอกชื่อเรื่องก่อนบันทึก');
      return;
    }

    const epsToCreate = parsedEpisodes.length > 0
      ? parsedEpisodes
      : (episodeInput.trim() ? [episodeInput.trim()] : (isEpisodeMode ? [] : ['']));

    if (epsToCreate.length === 0) {
      setParseFeedback('กรุณากรอกตอนที่ทำ เช่น 189 หรือ 189-202 หรือ 189, 191, 195-197');
      return;
    }

    const legacy = deriveLegacyDatesFromSteps(steps);
    const fallbackDeadline = legacy.date_deadline || legacy.date_mix || new Date().toISOString().split('T')[0];
    const mins = isEpisodeMode ? 0 : (parseFloat(minutesInput) || 0);

    const normalizedPak = normalizeHttpUrl(driveUrl);
    const normalizedMix = normalizeHttpUrl(driveUrlMix);

    const payload: Omit<JobItem, 'id'>[] = epsToCreate.map(ep => ({
      workspace: workspace.name,
      title: cleanTitle,
      episode: ep,
      minutes: mins,
      drive_url: normalizedPak,
      drive_url_mix: normalizedMix,
      on_air_url: '',
      date_glao: legacy.date_glao,
      date_pak: legacy.date_pak,
      date_mix: legacy.date_mix,
      date_sub: legacy.date_sub,
      date_deadline: fallbackDeadline,
      schedule_steps: steps,
      isIncludedInBilling: addJobTargetStatus === 'pending',
      status: addJobTargetStatus
    }));

    setSubmitting(true);
    try {
      const ok = await onSubmitJobs(payload);
      if (ok) {
        setChatPaste('');
        setEpisodeInput('');
        setMinutesInput('');
        setDriveUrl('');
        setDriveUrlMix('');
        setSteps([]);
        setParseFeedback(null);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const datalistId = `titles-${workspace.name.replace(/\s+/g, '-')}`;

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-[#12141a] border border-[#262933] rounded-2xl p-3.5 sm:p-5 space-y-3.5"
    >
      <div className="flex justify-between items-center gap-2 flex-wrap">
        <h2 className="text-xs font-bold text-red-400 tracking-wider uppercase">
          บันทึกงานใหม่ ({isEpisodeMode ? `฿${workspace.rate_per_unit.toLocaleString()}/ตอน` : `฿${workspace.rate_per_unit.toLocaleString()}/นาที`})
        </h2>
        <div className="flex bg-[#0a0b0e] p-0.5 rounded-lg border border-[#262933] text-[10px] sm:text-[11px]">
          <button
            type="button"
            onClick={() => onChangeTargetStatus('pending')}
            className={`px-2 py-0.5 rounded-md transition font-medium ${
              addJobTargetStatus === 'pending' ? 'bg-red-600 text-white' : 'text-[#8e94a4] hover:text-white'
            }`}
          >
            รอบปัจจุบัน
          </button>
          <button
            type="button"
            onClick={() => onChangeTargetStatus('billed')}
            className={`px-2 py-0.5 rounded-md transition font-medium ${
              addJobTargetStatus === 'billed' ? 'bg-[#1c1f28] text-amber-400' : 'text-[#8e94a4] hover:text-white'
            }`}
          >
            ประวัติเก่า (ปิดรอบแล้ว)
          </button>
        </div>
      </div>

      {/* Chat paste helper */}
      <div className="bg-[#0a0b0e] border border-[#262933] rounded-xl p-3 space-y-2">
        <button
          type="button"
          onClick={() => setShowChatHelper(!showChatHelper)}
          className="w-full flex items-center justify-between text-xs font-bold text-red-300 hover:text-red-200 transition"
        >
          <span className="flex items-center gap-1.5">
            <Sparkles size={13} className="text-red-400" />
            <span>วางข้อความแชทเพื่อแกะวัน &amp; ตอนอัตโนมัติ</span>
          </span>
          {showChatHelper ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>

        {showChatHelper && (
          <div className="space-y-2 pt-1">
            <textarea
              rows={4}
              value={chatPaste}
              onChange={(e) => setChatPaste(e.target.value)}
              placeholder={`วางข้อความจากแชท เช่น\nตำนานเทพกู้จักรวาล\nอีพี 99-113\n【พากย์】 18-19-20-21\n【มิกซ์】 22-23-24\n【ส่ง】 29`}
              className="w-full bg-[#12141a] border border-[#262933] rounded-xl px-3 py-2 text-xs text-white placeholder-[#454954] focus:border-red-500 focus:outline-none font-mono"
            />
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 text-[11px] text-[#8e94a4]">
                <span>เดือนอ้างอิง:</span>
                <input
                  type="month"
                  value={refMonth}
                  onChange={(e) => setRefMonth(e.target.value)}
                  className="bg-[#12141a] border border-[#262933] rounded-lg px-2 py-1 text-[11px] text-white font-mono focus:border-red-500 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleParseChat}
                className="ml-auto bg-[#1c1f28] hover:bg-[#262a36] text-red-300 border border-red-500/35 font-bold px-3 py-1.5 rounded-lg text-[11px] transition inline-flex items-center gap-1"
              >
                <Sparkles size={12} /> แกะข้อความเข้าฟอร์ม
              </button>
            </div>
          </div>
        )}
      </div>

      {parseFeedback && (
        <div className="text-[11px] text-amber-300 bg-amber-950/25 border border-amber-500/30 rounded-xl px-3 py-2 font-medium">
          {parseFeedback}
        </div>
      )}

      {/* Structured fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="text-xs text-[#8e94a4] block mb-1">ชื่อเรื่อง</label>
          <input
            type="text"
            list={datalistId}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={workspace.naming_mode === 'title' ? 'เช่น คัมภีร์วิถีเซียน' : 'เช่น DW335'}
            className="w-full bg-[#0a0b0e] border border-[#262933] rounded-xl px-3 py-2 text-xs text-white placeholder-[#454954] focus:border-red-500 focus:outline-none font-bold"
          />
          <datalist id={datalistId}>
            {existingTitles.map(t => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </div>

        <div>
          <label className="text-xs text-[#8e94a4] block mb-1">
            ตอนที่ทำ <span className="text-[10px] text-[#6b7280]">(เดี่ยว / ช่วง / กระโดด)</span>
          </label>
          <input
            type="text"
            value={episodeInput}
            onChange={(e) => setEpisodeInput(e.target.value)}
            placeholder="เช่น 189 หรือ 189-202 หรือ 189, 191, 195-197"
            className="w-full bg-[#0a0b0e] border border-[#262933] rounded-xl px-3 py-2 text-xs text-white placeholder-[#454954] focus:border-red-500 focus:outline-none font-mono"
          />
        </div>
      </div>

      {!isEpisodeMode && (
        <div>
          <label className="text-xs text-[#8e94a4] block mb-1">จำนวนนาที (ต่อรายการ)</label>
          <input
            type="number"
            step="any"
            min="0"
            value={minutesInput}
            onChange={(e) => setMinutesInput(e.target.value)}
            placeholder="เช่น 75"
            className="w-full bg-[#0a0b0e] border border-[#262933] rounded-xl px-3 py-2 text-xs text-white placeholder-[#454954] focus:border-red-500 focus:outline-none font-mono"
          />
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="text-xs text-[#8e94a4] block mb-1">ลิงก์ Drive ส่วนพากย์ (ถ้ามี)</label>
          <input
            type="text"
            value={driveUrl}
            onChange={(e) => setDriveUrl(e.target.value)}
            placeholder="https://drive.google.com/..."
            className="w-full bg-[#0a0b0e] border border-[#262933] rounded-xl px-3 py-2 text-xs text-white placeholder-[#454954] focus:border-emerald-500/70 focus:outline-none font-mono"
          />
        </div>
        <div>
          <label className="text-xs text-[#8e94a4] block mb-1">ลิงก์ Drive ส่วนมิกซ์ (ถ้ามี)</label>
          <input
            type="text"
            value={driveUrlMix}
            onChange={(e) => setDriveUrlMix(e.target.value)}
            placeholder="https://drive.google.com/..."
            className="w-full bg-[#0a0b0e] border border-[#262933] rounded-xl px-3 py-2 text-xs text-white placeholder-[#454954] focus:border-cyan-500/70 focus:outline-none font-mono"
          />
        </div>
      </div>

      <FlexibleScheduleEditor
        steps={steps}
        onChange={setSteps}
        referenceMonth={refMonth}
      />

      {itemCount > 0 && (
        <div className="bg-[#181a22] border border-[#262933] rounded-xl px-3 py-2 flex items-center justify-between text-xs">
          <span className="text-[#8e94a4]">
            จะบันทึกแยกทีละตอน: <strong className="text-white">{itemCount} รายการ</strong>
          </span>
          <span className="font-mono font-bold text-red-400">
            รวม ฿{estTotalMoney.toLocaleString()}
          </span>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full bg-red-600 hover:bg-red-500 text-white font-bold py-3 rounded-xl text-sm transition shadow-lg shadow-red-950/50 disabled:opacity-50"
      >
        {submitting
          ? 'กำลังบันทึก...'
          : addJobTargetStatus === 'pending'
            ? `บันทึก ${itemCount > 0 ? `${itemCount} รายการ` : 'งาน'} ลงรอบปัจจุบัน`
            : `บันทึก ${itemCount > 0 ? `${itemCount} รายการ` : 'งาน'} เป็นประวัติเก่า`}
      </button>
    </form>
  );
}
