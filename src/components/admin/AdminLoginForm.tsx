"use client";

import { useState, type FormEvent } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Spinner";
import type { AdminFieldErrors, AdminLoginData } from "@/lib/admin/types";

import { readAdminApiResponse, redirectToAdminPage } from "./api";

type AdminLoginFormProps = {
  authConfigured: boolean;
};

export function AdminLoginForm({ authConfigured }: AdminLoginFormProps) {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<AdminFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !authConfigured) {
      return;
    }

    const errors: AdminFieldErrors = {};
    if (login.trim() === "") {
      errors.login = "Укажите логин администратора.";
    }
    if (password === "") {
      errors.password = "Укажите пароль администратора.";
    }

    setFieldErrors(errors);
    setFormError(null);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ login: login.trim(), password }),
      });

      const result = await readAdminApiResponse<AdminLoginData>(response);
      if (!result.ok) {
        if (result.fields) {
          setFieldErrors(result.fields);
        }
        setFormError(result.message);
        setPassword("");
        return;
      }

      redirectToAdminPage("/admin");
    } catch {
      setFormError(
        "Не удалось связаться с сервером. Проверьте соединение и попробуйте ещё раз.",
      );
      setPassword("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
          Администрирование
        </p>
        <h1
          id="admin-login-heading"
          className="font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl"
        >
          Вход администратора
        </h1>
        <p className="text-sm leading-relaxed text-ink-muted">
          Панель управления бронями доступна только администратору отеля. После входа откроется
          список броней с возможностью отмены.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        aria-labelledby="admin-login-heading"
        aria-busy={submitting}
        className="mt-7 space-y-5"
      >
        {!authConfigured ? (
          <Alert variant="error" title="Вход временно недоступен">
            <p>
              Учётная запись администратора не настроена на сервере. Обратитесь к разработчику
              сайта.
            </p>
          </Alert>
        ) : null}

        {formError ? (
          <Alert variant="error" title="Не удалось войти">
            <p>{formError}</p>
          </Alert>
        ) : null}

        <fieldset disabled={submitting || !authConfigured} className="min-w-0 space-y-5 border-0 p-0">
          <legend className="sr-only">Логин и пароль администратора</legend>

          <Field id="admin-login" label="Логин" required error={fieldErrors.login}>
            <Input
              name="login"
              type="text"
              value={login}
              onChange={(event) => setLogin(event.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={254}
              placeholder="Логин администратора"
            />
          </Field>

          <Field id="admin-password" label="Пароль" required error={fieldErrors.password}>
            <Input
              name="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              maxLength={256}
              placeholder="Пароль"
            />
          </Field>

          <Button type="submit" size="lg" fullWidth disabled={submitting || !authConfigured}>
            {submitting ? (
              <>
                <Spinner className="size-4" label="Проверка данных" />
                Проверяем…
              </>
            ) : (
              "Войти"
            )}
          </Button>
        </fieldset>

        <p className="text-xs leading-relaxed text-ink-faint">
          Сессия хранится в защищённой cookie с флагом HttpOnly и действует 8 часов. Не входите в
          панель на чужих устройствах.
        </p>
      </form>
    </Card>
  );
}
