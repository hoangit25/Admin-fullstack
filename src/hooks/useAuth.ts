import { useMutation } from "@tanstack/react-query";
import { authService, type LoginPayload } from "../services/auth.service";

export function useLoginMutation() {
  return useMutation({
    mutationFn: (payload: LoginPayload) => authService.login(payload),
  });
}

export function useLogoutMutation() {
  return useMutation({
    mutationFn: () => authService.logout(),
  });
}
