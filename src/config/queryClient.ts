import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60, // 1 phút: Dữ liệu được coi là mới trong 1 phút, không fetch lại thừa thãi
      gcTime: 1000 * 60 * 5, // 5 phút: Giữ cache trong bộ nhớ 5 phút kể từ khi unmount
      retry: 1, // Tự thử lại 1 lần nếu gặp lỗi mạng
      refetchOnWindowFocus: false, // Tắt tự động refetch khi người dùng đổi tab (tránh giật UI trong Admin)
      refetchOnReconnect: true, // Tự động refetch khi có mạng trở lại
    },
    mutations: {
      retry: 0, // Mutation (tạo, sửa, xóa) không tự thử lại nếu backend trả lỗi
    },
  },
});
