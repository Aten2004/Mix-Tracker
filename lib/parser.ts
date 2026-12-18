export type BillingUnit = 'minute' | 'episode';
export type NamingMode = 'code' | 'title';
export type ScheduleMode = 'fixed' | 'flexible';
export type ScheduleStepKind = 'normal' | 'mix' | 'deadline';

export interface ScheduleStep {
  label: string;
  dates: string[];
  kind?: ScheduleStepKind;
}

export interface WorkspaceConfig {
  name: string;
  monthly_target: number;
  target_stories?: number | null;
  category_labels?: Record<string, string>;
  billing_unit: BillingUnit;
  rate_per_unit: number;
  tax_rate: number;
  naming_mode: NamingMode;
  schedule_mode: ScheduleMode;
}

export const DEFAULT_WORKSPACE_CONFIG: Omit<WorkspaceConfig, 'name'> = {
  monthly_target: 14700,
  target_stories: null,
  category_labels: { DW: 'DramaWave', GS: 'GoodShort' },
  billing_unit: 'minute',
  rate_per_unit: 15,
  tax_rate: 3,
  naming_mode: 'code',
  schedule_mode: 'fixed'
};

export interface JobItem {
  id: string;
  workspace: string;
  title: string;
  episode: string;
  minutes: number;
  drive_url?: string;    // ลิงก์ Drive สำหรับเปิดไฟล์งาน (หรือส่วนพากย์)
  drive_url_mix?: string; // ลิงก์ Drive ส่วนมิกซ์ (สำหรับทีมที่มี 2 ลิงก์)
  on_air_url?: string;
  date_glao: string;
  date_pak: string;
  date_mix: string;
  date_sub?: string;
  date_deadline: string;
  schedule_steps?: ScheduleStep[];
  isIncludedInBilling: boolean;
  status: 'pending' | 'billed'; // pending = รอบปัจจุบัน, billed = ปิดยอดไปแล้ว
  billingCycleId?: string;      // ผูกกับรอบบิลที่ปิด
}

export interface BillingCycle {
  id: string;
  workspace: string;
  title: string;
  cutoffDate: string;
  totalMinutes: number;
  grossIncome: number;
  taxAmount: number;
  netIncome: number;
  jobCount: number;
  jobIds: string[];
  createdAt: string;
}

export function isDateString(s: string): boolean {
  if (!s) return false;
  return /^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/.test(s.trim());
}

export function formatToStandardDate(str: string): string {
  if (!str || str.trim() === '-' || str.trim() === '') return '';
  const clean = str.trim().replace(/\//g, '-');
  const parts = clean.split('-');
  if (parts.length === 3) {
    const d = parts[0].padStart(2, '0');
    const m = parts[1].padStart(2, '0');
    let y = parts[2];
    if (y.length === 2) y = `20${y}`;
    return `${y}-${m}-${d}`;
  }
  return '';
}

export function formatToDisplayDate(isoStr: string): string {
  if (!isoStr) return '-';
  const parts = isoStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1]}-${parts[0].slice(2)}`;
  }
  return isoStr;
}

// แยกข้อความด่วน: รองรับทั้งแยกชื่อ_ตอน_นาที และดึงลิงก์ Drive อัตโนมัติหากก๊อปติดมาด้วย
export function parseQuickCode(input: string) {
  let text = input.trim();
  let extractedUrl = '';

  // ตรวจจับ URL หากผู้ใช้ก๊อปปี้ติดมาในช่องเดียวกัน
  const urlMatch = text.match(/(https?:\/\/[^\s]+)/);
  if (urlMatch) {
    extractedUrl = urlMatch[0];
    text = text.replace(extractedUrl, '').trim();
  }

  const parts = text.split('_');
  const title = parts[0] || '';
  const episode = parts.length >= 3 ? parts[1] : '';
  const minutes = parseFloat(parts.length >= 3 ? parts[2] : parts[1] || '0') || 0;
  return { title, episode, minutes, drive_url: extractedUrl };
}

// แกะข้อมูลแถวจาก Sheet หรือตาราง
export function parseSheetRow(text: string) {
  const cols = text.split(/\t+|\s{2,}/).map(c => c.trim()).filter(Boolean);
  if (cols.length === 0) return null;

  let title = '';
  let dateTokens: string[] = [];

  if (isDateString(cols[0])) {
    dateTokens = cols.filter(c => isDateString(c));
  } else {
    title = cols[0];
    dateTokens = cols.slice(1).filter(c => isDateString(c));
  }

  const isDW = title.toUpperCase().startsWith('DW');

  let date_glao = '';
  let date_pak = '';
  let date_mix = '';
  let date_sub = '';
  let date_deadline = '';

  if (isDW) {
    if (dateTokens.length >= 4) {
      date_glao = formatToStandardDate(dateTokens[0]);
      date_pak = formatToStandardDate(dateTokens[1]);
      date_mix = formatToStandardDate(dateTokens[2]);
      date_deadline = formatToStandardDate(dateTokens[3]);
    } else if (dateTokens.length === 3) {
      date_pak = formatToStandardDate(dateTokens[0]);
      date_mix = formatToStandardDate(dateTokens[1]);
      date_deadline = formatToStandardDate(dateTokens[2]);
    }
  } else {
    if (dateTokens.length >= 5) {
      date_glao = formatToStandardDate(dateTokens[0]);
      date_pak = formatToStandardDate(dateTokens[1]);
      date_mix = formatToStandardDate(dateTokens[2]);
      date_sub = formatToStandardDate(dateTokens[3]);
      date_deadline = formatToStandardDate(dateTokens[4]);
    } else if (dateTokens.length === 4) {
      date_glao = formatToStandardDate(dateTokens[0]);
      date_pak = formatToStandardDate(dateTokens[1]);
      date_mix = formatToStandardDate(dateTokens[2]);
      date_deadline = formatToStandardDate(dateTokens[3]);
    }
  }

  return { title, date_glao, date_pak, date_mix, date_sub, date_deadline };
}

function toIsoDate(year: number, month: number, day: number): string {
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    // Clamp invalid day (e.g., Feb 30) to last day of month
    const last = new Date(Date.UTC(year, month, 0));
    return `${last.getUTCFullYear()}-${String(last.getUTCMonth() + 1).padStart(2, '0')}-${String(last.getUTCDate()).padStart(2, '0')}`;
  }
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parseIsoParts(iso: string): { year: number; month: number; day: number } | null {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
}

export function expandDateRange(startIso: string, endIso: string): string[] {
  if (!startIso && !endIso) return [];
  if (!startIso) return [endIso];
  if (!endIso) return [startIso];

  const s = parseIsoParts(startIso);
  const e = parseIsoParts(endIso);
  if (!s || !e) return [startIso];

  const startMs = Date.UTC(s.year, s.month - 1, s.day);
  const endMs = Date.UTC(e.year, e.month - 1, e.day);
  if (endMs < startMs) return [startIso];

  const maxDays = 60;
  const result: string[] = [];
  for (let i = 0; i < maxDays; i++) {
    const cur = new Date(startMs + i * 86400000);
    const iso = `${cur.getUTCFullYear()}-${String(cur.getUTCMonth() + 1).padStart(2, '0')}-${String(cur.getUTCDate()).padStart(2, '0')}`;
    result.push(iso);
    if (cur.getTime() >= endMs) break;
  }
  return result;
}

export function parseEpisodeList(input: string): string[] {
  if (!input) return [];
  let text = input.trim();
  // Strip common prefixes and stop before trailing total/note phrases like "รวม15อีพี"
  text = text.replace(/^(?:อีพี|ep\.?|ตอนที่|ตอน)\s*/i, '');
  text = text.split(/(?:รวม|ทั้งหมด|\(|（)/)[0].trim();
  if (!text) return [];

  const normalized = text
    .replace(/[–—~]/g, '-')
    .replace(/\s*ถึง\s*/g, '-')
    .replace(/\s*-\s*/g, '-');

  const tokens = normalized.split(/[\s,、]+/).filter(Boolean);
  const result: string[] = [];
  const seen = new Set<string>();

  const pushEp = (ep: string) => {
    if (!ep || seen.has(ep)) return;
    seen.add(ep);
    result.push(ep);
  };

  for (const tok of tokens) {
    const rangeMatch = tok.match(/^(\d+)-(\d+)$/);
    if (rangeMatch) {
      const start = parseInt(rangeMatch[1], 10);
      const end = parseInt(rangeMatch[2], 10);
      if (!isNaN(start) && !isNaN(end)) {
        if (end >= start && end - start <= 300) {
          for (let n = start; n <= end; n++) pushEp(String(n));
        } else if (start > end && start - end <= 300) {
          for (let n = start; n >= end; n--) pushEp(String(n));
        } else {
          pushEp(String(start));
          pushEp(String(end));
        }
      }
      continue;
    }

    const singleMatch = tok.match(/^\d+(?:\.\d+)?$/);
    if (singleMatch) {
      pushEp(tok);
    }
  }

  return result;
}

export function summarizeEpisodeNumbers(episodes: string[]): string {
  if (episodes.length === 0) return '';
  const nums = episodes.map(e => Number(e));
  if (nums.some(n => !Number.isInteger(n) || n < 0)) {
    return episodes.join(', ');
  }

  const sorted = [...nums];
  const parts: string[] = [];
  let rangeStart = sorted[0];
  let prev = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === prev + 1) {
      prev = sorted[i];
    } else {
      parts.push(rangeStart === prev ? `${rangeStart}` : `${rangeStart}-${prev}`);
      rangeStart = sorted[i];
      prev = sorted[i];
    }
  }
  parts.push(rangeStart === prev ? `${rangeStart}` : `${rangeStart}-${prev}`);
  return parts.join(', ');
}

export function deriveLegacyDatesFromSteps(steps: ScheduleStep[]) {
  const findFirst = (matcher: RegExp) => {
    const found = steps.find(s => matcher.test(s.label) && s.dates.length > 0);
    return found ? found.dates[0] : '';
  };

  const mixStep =
    steps.find(s => s.kind === 'mix' && s.dates.length > 0) ||
    steps.find(s => /มิกซ์|mix/i.test(s.label) && !/qc/i.test(s.label) && s.dates.length > 0);

  const deadlineStep =
    [...steps].reverse().find(s => s.kind === 'deadline' && s.dates.length > 0) ||
    [...steps].reverse().find(s => s.dates.length > 0);

  const date_glao = findFirst(/เกลา/i);
  const date_pak = findFirst(/พากย์/i);
  const date_mix = mixStep ? mixStep.dates[0] : '';
  const date_sub = findFirst(/ซับ/i);
  const date_deadline = deadlineStep ? deadlineStep.dates[deadlineStep.dates.length - 1] : '';

  return { date_glao, date_pak, date_mix, date_sub, date_deadline };
}

function normalizeFullDateToken(tok: string): string {
  const raw = tok.trim();
  const clean = raw.replace(/\./g, '-').replace(/\//g, '-');
  const m = clean.match(/^(\d{1,4})-(\d{1,2})-(\d{1,4})$/);
  if (!m) return '';
  if (m[1].length === 4) {
    let y = parseInt(m[1], 10);
    if (y > 2400) y -= 543;
    const mo = parseInt(m[2], 10);
    const d = parseInt(m[3], 10);
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return '';
    return toIsoDate(y, mo, d);
  }
  const d = parseInt(m[1], 10);
  const mo = parseInt(m[2], 10);
  const yRaw = parseInt(m[3], 10);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return '';
  // Guard against consecutive day sequences like "09-10-11" being mistaken for DD-MM-YY
  if (!raw.includes('/') && !raw.includes('.') && m[3].length === 2 && d + 1 === mo && mo + 1 === yRaw) {
    return '';
  }
  let y = yRaw;
  if (y > 2400) y -= 543;
  else if (y < 100) y = y >= 60 ? 2500 + y - 543 : 2000 + y;
  return toIsoDate(y, mo, d);
}

function parseStepDatesFragment(
  fragment: string,
  state: { year: number; month: number; lastDay: number }
): string[] {
  const cleaned = fragment.replace(/[–—~]/g, '-').replace(/\s*ถึง\s*/g, '-').trim();
  if (!cleaned) return [];

  // Check for full dates (e.g., 09-12-2026 or 2026-12-09) without partial-matching "09-10-11-12"
  const fullDateMatches = cleaned.match(/(?<![\d\-/.])(?:\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4})(?![\d\-/.])/g);
  if (fullDateMatches && fullDateMatches.length > 0) {
    const isos = fullDateMatches.map(normalizeFullDateToken).filter(Boolean);
    if (isos.length > 0) {
      if (isos.length === 2 && /\s*-\s*/.test(cleaned)) {
        const expanded = expandDateRange(isos[0], isos[1]);
        const last = parseIsoParts(expanded[expanded.length - 1]);
        if (last) {
          state.year = last.year;
          state.month = last.month;
          state.lastDay = last.day;
        }
        return expanded;
      }
      const last = parseIsoParts(isos[isos.length - 1]);
      if (last) {
        state.year = last.year;
        state.month = last.month;
        state.lastDay = last.day;
      }
      return isos;
    }
  }

  // Day-only sequences like "09-10-11-12", "13-14", "25", "18, 19, 20"
  const groups = cleaned.split(/[\s,、]+/).filter(Boolean);
  const dates: string[] = [];

  const advanceIfWrapped = (day: number) => {
    if (state.lastDay > 0 && day < state.lastDay) {
      state.month += 1;
      if (state.month > 12) {
        state.month = 1;
        state.year += 1;
      }
    }
    state.lastDay = day;
  };

  for (const grp of groups) {
    if (/^\d{1,2}(?:-\d{1,2})+$/.test(grp)) {
      const nums = grp.split('-').map(n => parseInt(n, 10)).filter(n => n >= 1 && n <= 31);
      if (nums.length === 2) {
        const [a, b] = nums;
        advanceIfWrapped(a);
        const startIso = toIsoDate(state.year, state.month, a);
        if (b >= a) {
          for (let d = a; d <= b; d++) {
            state.lastDay = d;
            dates.push(toIsoDate(state.year, state.month, d));
          }
        } else {
          // Rollover range like 29-02
          let nextMonth = state.month + 1;
          let nextYear = state.year;
          if (nextMonth > 12) {
            nextMonth = 1;
            nextYear += 1;
          }
          const endIso = toIsoDate(nextYear, nextMonth, b);
          const expanded = expandDateRange(startIso, endIso);
          dates.push(...expanded);
          state.year = nextYear;
          state.month = nextMonth;
          state.lastDay = b;
        }
      } else {
        for (const d of nums) {
          advanceIfWrapped(d);
          dates.push(toIsoDate(state.year, state.month, d));
        }
      }
    } else if (/^\d{1,2}$/.test(grp)) {
      const d = parseInt(grp, 10);
      if (d >= 1 && d <= 31) {
        advanceIfWrapped(d);
        dates.push(toIsoDate(state.year, state.month, d));
      }
    }
  }

  return Array.from(new Set(dates)).sort();
}

function inferStepKind(label: string): ScheduleStepKind {
  const lower = label.toLowerCase();
  if (/ส่ง|เดดไลน์|deadline/.test(lower)) return 'deadline';
  if ((/มิกซ์|mix/.test(lower)) && !/qc/.test(lower)) return 'mix';
  return 'normal';
}

export function normalizeHttpUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function parseFlexibleChatSchedule(
  text: string,
  refYear: number,
  refMonth: number
) {
  let drive_url = '';
  let drive_url_mix = '';
  const unassignedUrls: string[] = [];

  const rawLines = text.split(/\r?\n/);
  for (let i = 0; i < rawLines.length; i++) {
    const rawLine = rawLines[i];
    const urls = rawLine.match(/(https?:\/\/[^\s]+)/g);
    if (!urls || urls.length === 0) continue;

    const lineLabel = rawLine.replace(/(https?:\/\/[^\s]+)/g, '').trim();
    const prevLine = i > 0 ? rawLines[i - 1].trim() : '';
    const prevHasUrl = /(https?:\/\/[^\s]+)/.test(prevLine);
    const contextText = lineLabel || (!prevHasUrl ? prevLine : '');

    for (const u of urls) {
      if (/มิกซ์|mix/i.test(contextText) && !drive_url_mix) {
        drive_url_mix = u;
      } else if (/พากย์|pak/i.test(contextText) && !drive_url) {
        drive_url = u;
      } else {
        unassignedUrls.push(u);
      }
    }
  }

  for (const u of unassignedUrls) {
    if (!drive_url) drive_url = u;
    else if (!drive_url_mix && u !== drive_url) drive_url_mix = u;
  }

  const lines = rawLines
    .map(l => l.replace(/(https?:\/\/[^\s]+)/g, '').trim())
    .filter(Boolean);

  let title = '';
  let episodes: string[] = [];
  let episodeExpr = '';
  const steps: ScheduleStep[] = [];
  const dateState = { year: refYear, month: refMonth, lastDay: 0 };

  const skipTitleRegex = /^(?:【|\[|\(|（|อีพี|ep\.?|ตอนที่|ตอน\s*\d|กำหนด|เบื้องต้น|บทเกลา|ปามาน|ประมาณ|สะดวก|กันมั้ย|รออีก)/i;
  const dateOnlyLineRegex = /^(?:\d{1,4}[-/.]\d{1,2}(?:[-/.]\d{1,4})*|\d{1,2})(?:[\s,、\-–~ถึง]+(?:\d{1,4}[-/.]\d{1,2}(?:[-/.]\d{1,4})*|\d{1,2}))*$/;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // 1. Check bracketed step header like 【พากย์】 09-10-11-12 or [มิกซ์] 13-14
    const bracketMatch = line.match(/^(?:【([^】]+)】|\[([^\]]+)\])\s*(.*)$/);
    if (bracketMatch) {
      const label = (bracketMatch[1] || bracketMatch[2] || '').trim();
      let datePart = (bracketMatch[3] || '').trim();
      if (!datePart && i + 1 < lines.length) {
        const nextLine = lines[i + 1];
        if (dateOnlyLineRegex.test(nextLine)) {
          datePart = nextLine;
          i += 1;
        }
      }
      const dates = parseStepDatesFragment(datePart, dateState);
      if (label && dates.length > 0) {
        steps.push({
          label,
          dates,
          kind: inferStepKind(label)
        });
      }
      continue;
    }

    // 2. Check episode line like "อีพี 99-113 รวม15อีพี" or "อีพี 189-202"
    if (/^(?:อีพี|ep\.?|ตอนที่|ตอน)\s*\d/i.test(line)) {
      const parsedEps = parseEpisodeList(line);
      if (parsedEps.length > 0 && episodes.length === 0) {
        episodes = parsedEps;
        episodeExpr = summarizeEpisodeNumbers(parsedEps);
      }
      continue;
    }

    // 3. Skip pure date lines or pure numbers
    if (dateOnlyLineRegex.test(line)) {
      continue;
    }

    // 4. Title heuristic
    if (!title && !skipTitleRegex.test(line)) {
      title = line;
    }
  }

  // Fallback: if no step explicitly tagged deadline, mark the last non-mix step as deadline
  if (steps.length > 0 && !steps.some(s => s.kind === 'deadline')) {
    const lastNonMixIdx = [...steps].reverse().findIndex(s => s.kind !== 'mix');
    if (lastNonMixIdx >= 0) {
      const actualIdx = steps.length - 1 - lastNonMixIdx;
      steps[actualIdx] = { ...steps[actualIdx], kind: 'deadline' };
    } else {
      const lastIdx = steps.length - 1;
      steps[lastIdx] = { ...steps[lastIdx], kind: 'deadline' };
    }
  }

  const legacy = deriveLegacyDatesFromSteps(steps);

  return {
    title,
    episodes,
    episodeExpr,
    drive_url,
    drive_url_mix,
    steps,
    ...legacy
  };
}

const THAI_SHORT_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

export function formatStepDateRange(dates: string[], compact = false): string {
  if (!dates || dates.length === 0) return '-';
  const sorted = [...dates].sort();
  const first = parseIsoParts(sorted[0]);
  const last = parseIsoParts(sorted[sorted.length - 1]);
  if (!first || !last) return sorted[0];

  const mName1 = THAI_SHORT_MONTHS[first.month - 1] || '';
  const mName2 = THAI_SHORT_MONTHS[last.month - 1] || '';

  if (sorted.length === 1) {
    return compact
      ? `${first.day}/${first.month}`
      : `${first.day} ${mName1}`;
  }

  // Check if dates are contiguous
  let isContiguous = true;
  for (let i = 1; i < sorted.length; i++) {
    const prev = parseIsoParts(sorted[i - 1]);
    const curr = parseIsoParts(sorted[i]);
    if (!prev || !curr) {
      isContiguous = false;
      break;
    }
    const diff = Date.UTC(curr.year, curr.month - 1, curr.day) - Date.UTC(prev.year, prev.month - 1, prev.day);
    if (diff !== 86400000) {
      isContiguous = false;
      break;
    }
  }

  if (isContiguous) {
    if (first.year === last.year && first.month === last.month) {
      return compact
        ? `${first.day}-${last.day}/${first.month}`
        : `${first.day}-${last.day} ${mName1}`;
    }
    return compact
      ? `${first.day}/${first.month}-${last.day}/${last.month}`
      : `${first.day} ${mName1} - ${last.day} ${mName2}`;
  }

  // Non-contiguous list
  const sameMonth = sorted.every(d => {
    const p = parseIsoParts(d);
    return p && p.year === first.year && p.month === first.month;
  });

  if (sameMonth) {
    const days = sorted.map(d => parseIsoParts(d)!.day).join(', ');
    return compact ? `${days}/${first.month}` : `${days} ${mName1}`;
  }

  return sorted
    .map(d => {
      const p = parseIsoParts(d);
      if (!p) return d;
      return compact ? `${p.day}/${p.month}` : `${p.day} ${THAI_SHORT_MONTHS[p.month - 1]}`;
    })
    .join(', ');
}

export function getJobMixDates(job: JobItem): string[] {
  if (job.schedule_steps && job.schedule_steps.length > 0) {
    const mixDates = job.schedule_steps
      .filter(s => s.kind === 'mix')
      .flatMap(s => s.dates || []);
    if (mixDates.length > 0) return Array.from(new Set(mixDates)).sort();
  }
  return job.date_mix ? [job.date_mix] : [];
}

export function getJobDeadlineDates(job: JobItem): string[] {
  if (job.schedule_steps && job.schedule_steps.length > 0) {
    const dlDates = job.schedule_steps
      .filter(s => s.kind === 'deadline')
      .flatMap(s => s.dates || []);
    if (dlDates.length > 0) return Array.from(new Set(dlDates)).sort();
  }
  return job.date_deadline ? [job.date_deadline] : [];
}

export function getJobDateBounds(job: JobItem): { start: string; end: string } {
  if (job.schedule_steps && job.schedule_steps.length > 0) {
    const allDates = job.schedule_steps.flatMap(s => s.dates || []).filter(Boolean).sort();
    if (allDates.length > 0) {
      return { start: allDates[0], end: allDates[allDates.length - 1] };
    }
  }
  const candidates = [job.date_glao, job.date_pak, job.date_mix, job.date_sub, job.date_deadline]
    .filter((d): d is string => Boolean(d))
    .sort();
  if (candidates.length === 0) return { start: '', end: '' };
  return { start: candidates[0], end: candidates[candidates.length - 1] };
}

export function getJobStepsOnDate(job: JobItem, isoDate: string): ScheduleStep[] {
  if (job.schedule_steps && job.schedule_steps.length > 0) {
    return job.schedule_steps.filter(s => (s.dates || []).includes(isoDate));
  }
  const matched: ScheduleStep[] = [];
  if (job.date_glao === isoDate) matched.push({ label: 'วันเกลา', dates: [isoDate], kind: 'normal' });
  if (job.date_pak === isoDate) matched.push({ label: 'วันพากย์', dates: [isoDate], kind: 'normal' });
  if (job.date_mix === isoDate) matched.push({ label: 'วันมิกซ์', dates: [isoDate], kind: 'mix' });
  if (job.date_sub === isoDate) matched.push({ label: 'วันซับ', dates: [isoDate], kind: 'normal' });
  if (job.date_deadline === isoDate) matched.push({ label: 'เดดไลน์ส่ง', dates: [isoDate], kind: 'deadline' });
  return matched;
}