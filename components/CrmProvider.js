"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";

const CrmContext = createContext(null);

export function useCrm() {
  return useContext(CrmContext);
}

const TABLES = ["companies", "contacts", "deals", "tasks"];

export function CrmProvider({ userId, children }) {
  const supabase = createClient();
  const [data, setData] = useState({ companies: [], contacts: [], deals: [], tasks: [] });
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const results = await Promise.all(
      TABLES.map((t) =>
        supabase.from(t).select("*").order("created_at", { ascending: false })
      )
    );
    const next = {};
    TABLES.forEach((t, i) => {
      next[t] = results[i].data || [];
    });
    setData(next);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const create = useCallback(
    async (table, values) => {
      const { data: rows, error } = await supabase
        .from(table)
        .insert({ ...values, user_id: userId })
        .select();
      if (error) throw error;
      setData((d) => ({ ...d, [table]: [rows[0], ...d[table]] }));
      return rows[0];
    },
    [supabase, userId]
  );

  const update = useCallback(
    async (table, id, values) => {
      const { data: rows, error } = await supabase
        .from(table)
        .update(values)
        .eq("id", id)
        .select();
      if (error) throw error;
      setData((d) => ({
        ...d,
        [table]: d[table].map((r) => (r.id === id ? rows[0] : r)),
      }));
      return rows[0];
    },
    [supabase]
  );

  const remove = useCallback(
    async (table, id) => {
      const { error } = await supabase.from(table).delete().eq("id", id);
      if (error) throw error;
      setData((d) => ({ ...d, [table]: d[table].filter((r) => r.id !== id) }));
    },
    [supabase]
  );

  const value = {
    ...data,
    loading,
    create,
    update,
    remove,
    findCompany: (id) => data.companies.find((c) => c.id === id),
    findContact: (id) => data.contacts.find((c) => c.id === id),
  };

  return <CrmContext.Provider value={value}>{children}</CrmContext.Provider>;
}
