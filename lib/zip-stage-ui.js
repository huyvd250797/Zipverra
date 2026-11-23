/** Pure UI gating for a staged ZIP. Never interpret "Review ready" as "server ready". */
export function zipStageUi(stage, file) {
  if (!file) return { code:'NO_FILE', ready:false, retry:false, label:'Chọn ZIP để tiếp tục', detail:'' };
  if (!stage) return { code:'WAITING', ready:false, retry:true, label:'ZIP chưa được tải lên server', detail:'Nhấn Thử lại để chuẩn bị Push nền.' };
  if (stage.state === 'ready') {
    if (stage.filename !== file.name || stage.bytes !== file.size)
      return {code:'MISMATCH',ready:false,retry:true,label:'ZIP đã thay đổi',detail:'Tải lại ZIP trước khi Push.'};
    return {code:'READY',ready:true,retry:false,label:'✓ ZIP đã sẵn sàng',detail:''};
  }
  if (stage.state === 'uploading') {
    const percentage = Number.isFinite(stage.percentage) ? Math.max(0, Math.min(100, Math.floor(stage.percentage))) : 0;
    return {code:'UPLOADING',ready:false,retry:false,label:`Đang tải ZIP lên server · ${percentage}%`,detail:'Cần hoàn tất bước này trước khi Push nền.'};
  }
  if (stage.state === 'failed') {
    return {code:'FAILED',ready:false,retry:true,label:'Không chuẩn bị được ZIP',detail:explainZipStageError(stage.error)};
  }
  return {code:'UNKNOWN',ready:false,retry:true,label:'ZIP chưa sẵn sàng',detail:'Thử tải ZIP lên server lại.'};
}
export function explainZipStageError(message) {
  const raw = typeof message === 'string' ? message.trim().slice(0,300) : '';
  if (/BLOB_READ_WRITE_TOKEN|Private Blob|blob chưa được cấu hình|PRIVATE_BLOB_REQUIRED/i.test(raw))
    return 'Vercel chưa kết nối Private Blob (BLOB_READ_WRITE_TOKEN). Kiểm tra Storage và deploy lại.';
  if (/401|403|not authenticated|đăng nhập|Access denied|invalid token|unauthoriz/i.test(raw))
    return 'Không có quyền tải ZIP. Kiểm tra đăng nhập GitHub và Private Blob trên Vercel.';
  if (/timeout|timed out|AbortError|không phản hồi|quá lâu/i.test(raw))
    return 'Upload ZIP bị gián đoạn. Kiểm tra mạng rồi nhấn Thử lại.';
  if (/Failed to fetch|NetworkError|network|internet|offline/i.test(raw))
    return 'Không kết nối được Vercel Blob. Kiểm tra mạng rồi nhấn Thử lại.';
  return raw || 'Upload ZIP thất bại. Kiểm tra kết nối và nhấn Thử lại.';
}
