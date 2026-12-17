"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Employee } from "@/lib/team";

type ListResponse = { employees: Employee[]; departments: string[] };

export function useEmployees(status: Employee["status"]) {
  const [data, setData] = useState<ListResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let live = true;
    api<ListResponse>(`/api/employees?status=${status}`)
      .then((res) => {
        if (!live) return;
        setData(res);
        setError(null);
      })
      .catch((err: Error) => live && setError(err.message));
    // ignore a slow response if something newer was asked for
    return () => {
      live = false;
    };
  }, [status, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const retry = useCallback(() => {
    setError(null);
    setData(null);
    setVersion((v) => v + 1);
  }, []);

  return { employees: data?.employees ?? null, departments: data?.departments ?? [], error, reload, retry };
}
