"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { FiClock, FiRefreshCw, FiSave } from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import { Paragraph } from "@/components/ui/Paragraph";
import { Title } from "@/components/ui/Title";
import { BusinessDayCard } from "../BusinessDayCard";
import { DotLoader } from "@/components/ui/Loadings/DotLoader";
import {
  getBusinessHours,
  saveBusinessHours,
} from "../../services/businessHoursApiService";
import { weeklyBusinessHoursSchema } from "../../schemas/businessHoursSchemas";

const DAYS_OF_WEEK = [
  { weekday: 0, label: "Domingo" },
  { weekday: 1, label: "Segunda-feira" },
  { weekday: 2, label: "Terça-feira" },
  { weekday: 3, label: "Quarta-feira" },
  { weekday: 4, label: "Quinta-feira" },
  { weekday: 5, label: "Sexta-feira" },
  { weekday: 6, label: "Sábado" },
];

function createEmptyDays(hours = []) {
  const days = DAYS_OF_WEEK.map((day) => ({ ...day, intervals: [] }));
  for (const interval of hours) {
    const day = days.find((item) => item.weekday === interval.weekday);
    if (day) {
      day.intervals.push({
        opens_at: interval.opens_at,
        closes_at: interval.closes_at,
      });
    }
  }
  return days;
}

export function BusinessHoursPage() {
  const [form, setForm] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [loadKey, setLoadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    getBusinessHours()
      .then((data) => {
        if (!active) return;
        setForm({
          days: createEmptyDays(data.hours),
        });
        setError("");
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadKey]);

  const updateDay = (weekday, updater) => {
    setForm((current) => ({
      ...current,
      days: current.days.map((day) =>
        day.weekday === weekday ? updater(day) : day,
      ),
    }));
  };

  const handleToggleDay = (weekday, isOpen) => {
    updateDay(weekday, (day) => ({
      ...day,
      intervals: isOpen ? [{ opens_at: "09:00", closes_at: "18:00" }] : [],
    }));
  };

  const handleChangeInterval = (weekday, index, field, value) => {
    updateDay(weekday, (day) => ({
      ...day,
      intervals: day.intervals.map((interval, currentIndex) =>
        currentIndex === index ? { ...interval, [field]: value } : interval,
      ),
    }));
  };

  const handleRemoveInterval = (weekday, index) => {
    updateDay(weekday, (day) => ({
      ...day,
      intervals: day.intervals.filter(
        (_, currentIndex) => currentIndex !== index,
      ),
    }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setError("");

    const payload = {
      hours: form.days.flatMap((day) =>
        day.intervals.map((interval) => ({
          weekday: day.weekday,
          opens_at: interval.opens_at,
          closes_at: interval.closes_at,
        })),
      ),
    };
    const validation = weeklyBusinessHoursSchema.safeParse(payload);
    if (!validation.success) {
      setError(
        validation.error.issues[0]?.message || "Revise os horários informados.",
      );
      return;
    }

    setIsSaving(true);
    try {
      const saved = await saveBusinessHours(validation.data);
      setForm({
        days: createEmptyDays(saved.hours),
      });
      toast.success("Horários de funcionamento salvos.");
    } catch (requestError) {
      setError(requestError.message);
      toast.error(requestError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRetry = () => {
    setForm(null);
    setError("");
    setLoadKey((current) => current + 1);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16 h-[620px] ">
        <DotLoader />
      </div>
    );
  }

  if (!form) {
    return (
      <div className="space-y-4">
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
        <Button type="button" onClick={handleRetry} className="w-auto">
          Tentar novamente
        </Button>
      </div>
    );
  }

  const openDayCount = form.days.filter(
    (day) => day.intervals.length > 0,
  ).length;

  return (
    <div className="flex flex-col  ">
      <header className="flex flex-col gap-4 border-b border-slate-100 pb-2 px-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-blue-700">
            <FiClock className="h-4 w-4" />
            <span className="text-[10px] font-bold uppercase tracking-[0.18em]">
              Atendimento
            </span>
          </div>
          <Title
            H={2}
            text="Horários de funcionamento"
            className="text-xl font-bold tracking-tight text-slate-900"
          />
          <Paragraph
            text="Defina em quais dias e horários sua empresa atende. Um intervalo por dia."
            className="mt-1 max-w-2xl text-sm text-slate-500"
          />
        </div>
      </header>

      <form
        id="business-hours-form"
        onSubmit={handleSave}
        className="flex-1 space-y-5 overflow-auto  max-h-[450px]  "
      >
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-blue-50 px-3 py-1.5 font-semibold text-blue-700">
            {openDayCount} {openDayCount === 1 ? "dia aberto" : "dias abertos"}
          </span>
        </div>

        <div className="grid gap-3 lg:grid-cols-4">
          {form.days.map((day) => (
            <BusinessDayCard
              key={day.weekday}
              day={day}
              onToggle={(isOpen) => handleToggleDay(day.weekday, isOpen)}
              onChangeInterval={(index, field, value) =>
                handleChangeInterval(day.weekday, index, field, value)
              }
              onRemoveInterval={(index) =>
                handleRemoveInterval(day.weekday, index)
              }
              disabled={isSaving}
            />
          ))}
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {error}
          </p>
        )}
      </form>

      <footer className="flex-shrink-0 border-t border-slate-100 bg-white/95 backdrop-blur-sm px-2 py-4 sticky bottom-0 z-10">
        <div className="max-w-7xl mx-auto">
          <Button
            type="submit"
            form="business-hours-form"
            leftIcon={FiSave}
            isLoading={isSaving}
            disabled={isSaving}
            className="w-full sm:w-auto"
          >
            Salvar horários
          </Button>
        </div>
      </footer>
    </div>
  );
}
