/** Bài giảng điện tử: xử lý tiến độ lưu và chèn đoạn mã cầu nối vào file HTML của giáo viên */

export const MAX_HTML_BYTES = 3 * 1024 * 1024;
export type LessonState = Record<string, string>;

/** Chỉ giữ dữ liệu tiến độ hợp lệ: khóa và giá trị là chữ, giới hạn số lượng và độ dài */
export function sanitizeState(raw: unknown): LessonState {
  const out: LessonState = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  let total = 0;
  let n = 0;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (n >= 300) break;
    if (k.length === 0 || k.length > 200 || typeof v !== "string") continue;
    const val = v.slice(0, 5000);
    total += k.length + val.length;
    if (total > 200_000) break;
    out[k] = val;
    n++;
  }
  return out;
}

export const countFilled = (s: LessonState) => Object.values(s).filter((v) => v.trim() !== "").length;

/**
 * Bài giảng chạy trong khung cách ly (không có quyền truy cập cookie, localStorage hay tài khoản của web),
 * nên localStorage của trình duyệt không dùng được. Đoạn mã này thay bằng kho lưu trong bộ nhớ:
 * dữ liệu cũ được nạp sẵn từ máy chủ, dữ liệu mới được báo về trang cha để lưu vào cơ sở dữ liệu.
 */
const SHIM = `(function(){
  var persist = (window.__TINHOCSO_STATE__ && typeof window.__TINHOCSO_STATE__ === 'object') ? window.__TINHOCSO_STATE__ : {};
  var timer = null;
  function send(){ try { parent.postMessage({ source: 'tinhocso', type: 'state', data: persist }, '*'); } catch (e) {} }
  function schedule(){ if (timer) return; timer = setTimeout(function(){ timer = null; send(); }, 300); }
  function make(box, save){
    var s = {
      getItem: function(k){ k = String(k); return Object.prototype.hasOwnProperty.call(box.d, k) ? box.d[k] : null; },
      setItem: function(k, v){ box.d[String(k)] = String(v); if (save) schedule(); },
      removeItem: function(k){ delete box.d[String(k)]; if (save) schedule(); },
      clear: function(){ for (var k in box.d) delete box.d[k]; if (save) schedule(); },
      key: function(i){ var ks = Object.keys(box.d); return i < ks.length ? ks[i] : null; }
    };
    Object.defineProperty(s, 'length', { get: function(){ return Object.keys(box.d).length; } });
    return s;
  }
  var local = make({ d: persist }, true), session = make({ d: {} }, false);
  try { Object.defineProperty(window, 'localStorage', { configurable: true, get: function(){ return local; } }); } catch (e) {}
  try { Object.defineProperty(window, 'sessionStorage', { configurable: true, get: function(){ return session; } }); } catch (e) {}
})();`;

const jsonForScript = (v: unknown) =>
  JSON.stringify(v).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

export function injectShim(html: string, state: LessonState): string {
  const tag = `<script>window.__TINHOCSO_STATE__=${jsonForScript(state)};${SHIM}</script>`;
  const after = (re: RegExp) => {
    const m = re.exec(html);
    return m ? html.slice(0, m.index + m[0].length) + tag + html.slice(m.index + m[0].length) : null;
  };
  return after(/<head(\s[^>]*)?>/i) ?? after(/<html(\s[^>]*)?>/i) ?? after(/^\s*<!doctype[^>]*>/i) ?? tag + html;
}

/** Tiêu đề bảo mật cho trang bài giảng: tài liệu luôn bị cách ly kể cả khi mở thẳng trong tab mới */
export const LESSON_HEADERS: Record<string, string> = {
  "Content-Type": "text/html; charset=utf-8",
  "Content-Security-Policy":
    "sandbox allow-scripts allow-modals allow-popups allow-popups-to-escape-sandbox allow-forms allow-downloads allow-presentation",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Cache-Control": "private, no-store",
};
