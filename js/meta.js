// PDF 附帶資訊的清理與合併。主頁面與 Worker 共用，不碰 DOM。
(function (root) {
    const GENERIC_TITLE = /^(powerpoint ?(簡報|演示文稿|presentation)|presentation ?\d*|投影片 ?\d*|簡報 ?\d*|幻灯片 ?\d*|slide ?\d*|文件 ?\d*|document ?\d*|untitled.*|未命名.*|新增.*簡報|新增 ?microsoft.*|book ?\d*|活頁簿 ?\d*)$/i;
    const GENERIC_AUTHOR = /^(users?|administrator|admin|pc|owner|使用者|用户|用戶|windows ?(user|使用者)|microsoft( office)? ?user|author|unknown|default|asus|acer|hp|dell|lenovo|apple|預設|系統管理員)$/i;
    const APP_PREFIX = /^microsoft (office )?(word|powerpoint|excel) *- */i;
    const EXTENSION = /\.(docx?|pptx?|xlsx?|pdf|odt|odp|pages|key)$/i;

    // 編碼錯誤：替代字元、控制字元、私用區、UTF-8 被當成單位元組讀、大量高位拉丁字元
    function garbled(text) {
        if (/[\u0000-\u001f\u007f-\u009f\ufffd\ue000-\uf8ff]/.test(text) || /\?{3,}/.test(text)) return true;
        if (/[\u00c2-\u00f4][\u0080-\u00bf]/.test(text)) return true;
        const high = text.match(/[\u0080-\u00ff]/g);
        return !!high && high.length / text.length > 0.4;
    }

    function tidy(value) {
        return String(value || '').replace(/\s+/g, ' ').trim();
    }

    // 有意義的標題才回傳，否則空字串
    function cleanTitle(value) {
        let t = tidy(value).replace(APP_PREFIX, '');
        while (EXTENSION.test(t)) t = t.replace(EXTENSION, '').trim();
        return !t || garbled(t) || GENERIC_TITLE.test(t) ? '' : t;
    }

    // 章節名稱不能空白，清不出東西就退回不含副檔名的檔名
    function chapterTitle(fileName) {
        return cleanTitle(fileName) || tidy(fileName).replace(/\.pdf$/i, '');
    }

    // 依檔案順序合併作者，去掉佔位帳號與重複
    function mergeAuthors(values) {
        const seen = new Map();
        for (const value of values) {
            for (const part of String(value || '').split(/[;；、|]/)) {
                const name = tidy(part);
                if (!name || garbled(name) || GENERIC_AUTHOR.test(name)) continue;
                const key = name.toLowerCase();
                if (!seen.has(key)) seen.set(key, name);
            }
        }
        return [...seen.values()].join('、');
    }

    // 關鍵字沿用各檔原有的，不從內文猜
    function mergeKeywords(values) {
        const seen = new Map();
        for (const value of values) {
            for (const part of String(value || '').split(/[,，;；、|]/)) {
                const word = tidy(part);
                if (word && !garbled(word) && !seen.has(word.toLowerCase())) seen.set(word.toLowerCase(), word);
            }
        }
        return [...seen.values()].join('、');
    }

    root.HapMeta = { cleanTitle, chapterTitle, mergeAuthors, mergeKeywords };
})(typeof self !== 'undefined' ? self : globalThis);
