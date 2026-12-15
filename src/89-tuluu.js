// ===== Tự động lưu (B1b) vào ô lưu tạm. Không đụng DOM / three → test được trong Node (tools/test_save.js).
// Không đổi định dạng bản lưu: dùng đúng Save.store().saveSuspend như nút lưu tay.
const TuLuu = {
  // Đang trong trận thật và Play cho lưu tạm (lượt ta, không có gì đang chạy).
  can(G, Play) { return !!(G.campaign && G.store && G.play && !G.title && !G.intro && !G.rest && !G.cs && !G.ending && !G.leaving && Play.canSuspend(G.play)); },
  // Gọi mỗi bước game: lưu một lần ở lúc đầu tiên rảnh tay của mỗi lượt ta (sau băng chữ, chưa quân nào đi).
  turnStart(G, Play) {
    if (!this.can(G, Play)) return null;
    const k = (G.play.S.round | 0) + ':' + G.play.S.turn; if (G.autoKey === k) return null;
    G.autoKey = k; this.snap(G); return G.store.saveSuspend(G.campaign, G.play);
  },
  // Bản chụp đầu lượt ta (Đèn kéo quân, P6 chơi lại lượt khi thua). Vừa nạp lưu tạm mà đã có bản đúng chương / hiệp / lượt
  // này thì giữ (nạp lại giữa lượt vẫn lùi về đầu lượt). Màn thử / sáo không có.
  snap(G) {
    const S = G.play.S; if (S.trial || S.flute) { G.turnEnv = null; return; }
    const ch = G.chapter && G.chapter.id, key = Save.turnKey(ch, S), r = G.store.load('turn');
    const keep = G.title_resumed && !G.snapped && r.ok && r.data.key === key; G.snapped = true;   // chỉ tin bản cũ ngay sau khi nạp lưu tạm
    if (keep) { G.turnEnv = r.data; return; }
    G.turnEnv = Save.envTurn(G.campaign, G.play, ch, Date.now()); G.store.saveRaw('turn', G.turnEnv);
  },
  // Cảnh phim chạy sau bản chụp: không cho Đèn kéo quân lùi qua (cảnh sẽ chạy lại). P6 vẫn được.
  markScene(G) {
    const E = G.turnEnv; if (!E || E.scene || !G.cs || !G.play || G.play.over) return;
    if (E.key !== Save.turnKey(G.chapter && G.chapter.id, G.play.S)) return;
    E.scene = true; G.store.saveRaw('turn', E);
  },
  // Trang bị ẩn / đóng: lưu nếu đang ở trạng thái hợp lệ.
  hidden(G, Play) { return this.can(G, Play) ? G.store.saveSuspend(G.campaign, G.play) : null; },
};
