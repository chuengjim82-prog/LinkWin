import { createContext, useContext } from "react";

export const DeniedActions = createContext<readonly string[] | undefined>(
  undefined,
);

export function useFunctionAccess() {
  const denied = useContext(DeniedActions);
  return (action: string) => !denied?.includes(action);
}
