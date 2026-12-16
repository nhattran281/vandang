// ===== Tự động lưu (B1b) vào ô lưu tạm. Không đụng DOM / three → test được trong Node (tools/test_save.js).
// Dùng chung Save.store().saveSuspend với nút lưu tay, kèm ảnh chụp đầu lượt.
const TuLuu = {
  // Đang trong trận thật và Play cho lưu tạm (lượt ta, không có gì đang chạy).
  can(G, Play) { return !!(G.campaign && G.store && G.play && !G.title && !G.intro && !G.rest && !G.cs && !G.ending && !G.leaving && G.rewinding == null && Play.canSuspend(G.play)); },
  // Gọi mỗi bước game: lưu một lần ở lúc đầu tiên rảnh tay của mỗi lượt ta (sau băng chữ, chưa quân nào đi).
  turnStart(G, Play) {
    if (!this.can(G, Play)) return null;
    const k = (G.play.S.round | 0) + ':' + G.play.S.turn; if (G.autoKey === k) return null;
    G.autoKey = k;
    if (G.play.turnStart?.battle.turn !== G.play.S.turn) {
      G.play.turnStart = Save.turnSnapshot(G.play);
      G.play.rewindBlocked = false;
    }
    return G.store.saveSuspend(G.campaign, G.play);
  },
  // Trang bị ẩn / đóng: lưu nếu đang ở trạng thái hợp lệ.
  hidden(G, Play) { return this.can(G, Play) ? G.store.saveSuspend(G.campaign, G.play) : null; },
};
