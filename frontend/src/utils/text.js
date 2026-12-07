// Bỏ dấu và chữ hoa để gõ "da lat" vẫn ra "Đà Lạt". Mỗi ký tự (dạng NFC) đổi thành đúng một ký tự,
// nên vị trí khớp trên chuỗi đã bỏ dấu dùng lại được trên chuỗi gốc để tô đậm phần khớp
export const normalizeSearchText = (text) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase();
