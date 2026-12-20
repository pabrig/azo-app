import { COMMISSION_PENALTY_OPTIONS } from "../domain/score-entry";
import type { ConfirmOptions } from "./confirm";

export function toastOk(detail: string) {
  return `Listo: ${detail}`;
}

export function toastFail(detail: string) {
  return `No se pudo: ${detail}`;
}

export function confirmSaveFecha(isNew: boolean, name: string): ConfirmOptions {
  const label = name.trim() || "esta fecha";
  return isNew
    ? {
        title: "Crear fecha",
        message: `¿Crear ${label} en el calendario del campeonato?`,
        confirmLabel: "Crear fecha"
      }
    : {
        title: "Guardar cambios",
        message: `¿Guardar los cambios en ${label}?`,
        confirmLabel: "Guardar"
      };
}

export function confirmSaveClass(isNew: boolean, name: string): ConfirmOptions {
  const label = name.trim() || "esta clase";
  return isNew
    ? {
        title: "Crear clase",
        message: `¿Agregar la clase ${label} al campeonato?`,
        confirmLabel: "Crear clase"
      }
    : {
        title: "Guardar clase",
        message: `¿Guardar los cambios en la clase ${label}?`,
        confirmLabel: "Guardar"
      };
}

export function confirmSaveWhatsapp(): ConfirmOptions {
  return {
    title: "Publicar canal",
    message: "¿Actualizar el enlace del grupo oficial de WhatsApp para todos los timoneles?",
    confirmLabel: "Publicar"
  };
}

export function confirmSaveSailor(name: string): ConfirmOptions {
  return {
    title: "Guardar inscripto",
    message: `¿Guardar los datos y las fechas de inscripción de ${name.trim() || "este timonel"}?`,
    confirmLabel: "Guardar"
  };
}

export function scoreChoiceLabel(value: string) {
  const cell = value.trim();
  if (!cell) return "sin cargar";
  const penalty = COMMISSION_PENALTY_OPTIONS.find((item) => item.value === cell);
  if (penalty) return penalty.label;
  return `puesto ${cell}`;
}

export function confirmSaveScore(input: {
  sailNumber: string;
  sailorName: string;
  raceNumber: number;
  previous: string;
  next: string;
}): ConfirmOptions {
  const prev = scoreChoiceLabel(input.previous);
  const next = scoreChoiceLabel(input.next);
  const isNew = !input.previous.trim();
  return {
    title: isNew ? "Cargar resultado" : "Corregir resultado",
    message: `${input.sailNumber} · ${input.sailorName} — Regata R${input.raceNumber}: ${prev} → ${next}. ¿Confirmar?`,
    confirmLabel: isNew ? "Cargar" : "Guardar"
  };
}