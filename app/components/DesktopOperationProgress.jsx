'use client';
import { memo } from 'react';

const PHASES={
  ANALYZING:'Đang đọc & kiểm tra ZIP',
  PREFLIGHT:'Đang kiểm tra repository',
  UPLOADING:'Đang tải source lên GitHub',
  COMMITTING:'Đang tạo commit',
  VERIFYING:'Đang xác minh GitHub',
  UNCONFIRMED:'Cần xác minh Commit',
  FAILED:'Xử lý không thành công',
  SUCCEEDED:'Đã xác minh thành công'
};
/** Standalone PC progress, visible without opening Activity. Percent describes a measured analysis/upload phase, not whole-job completion. */
export default memo(function DesktopOperationProgress({phase,progress=0,busy=false,error='',status='',transfer=null,validation=null}){
  if(!busy && !error && !['UNCONFIRMED','FAILED'].includes(phase)) return null;
  const value=Math.max(0,Math.min(100,Math.round(Number(progress)||0)));
  const failed=Boolean(error);
  const measured=busy && ['ANALYZING','UPLOADING'].includes(phase);
  return <section className={`zip3915-progress${failed?' is-error':''}`} role="region" aria-label="Tiến trình xử lý ZIP và Push">
    <div className="zip3915-progress-head">
      <span className="zip3915-progress-icon" aria-hidden="true">{failed?'!':busy?'↻':'i'}</span>
      <div className="zip3915-progress-description">
        <strong>{failed?'Cần kiểm tra':PHASES[phase]||'Đang xử lý'}</strong>
        <small role={failed?'alert':'status'}>{error || status || 'Đang xử lý...'}</small>
      </div>
      {!failed&&measured&&<output className="zip3915-progress-percent" aria-live="off">{value}%</output>}
    </div>
    {!failed&&<div className={`zip3915-progress-track${measured?'':' z311-indeterminate'}`} role="progressbar" aria-valuenow={measured?value:undefined} aria-valuemin={0} aria-valuemax={100} aria-label="Tiến độ xử lý theo từng giai đoạn">
      <div className="zip3915-progress-fill" style={{width:`${value}%`}}/>
    </div>}
    {validation?.total > 0 && (phase==='ANALYZING' || failed) && <div className="zip3915-progress-meta" aria-live="polite"><span>Đã kiểm tra {validation.processed}/{validation.total} file</span><span>Không hợp lệ: {validation.invalid ?? 0}</span></div>}
    {transfer?.total>0 && !failed && <div className="zip3915-progress-meta"><span>{transfer.completed}/{transfer.total} file</span><span>{transfer.speedBytesPerSec>0?`${(transfer.speedBytesPerSec/1024/1024).toFixed(1)} MB/s`: 'Đang chuẩn bị...'}</span></div>}
  </section>;
});
