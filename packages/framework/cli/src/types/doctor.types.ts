/**
 * Типы для команды самодиагностики `doctor`.
 *
 * Команда `doctor` запускает набор проверок (client-level + доменные) и
 * возвращает агрегированный {@link DoctorReport}. Доменные проверки
 * передаются вызывающим кодом через `extraChecks` — framework к доменной
 * модели агностичен.
 *
 * @packageDocumentation
 */

export type {
  DoctorCheck,
  DoctorCheckResult,
  DoctorCheckStatus,
  DoctorReport,
  DoctorCommandOptions,
} from '../types.js';
