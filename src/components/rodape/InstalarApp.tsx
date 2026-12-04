"use client";

import { useEffect, useState } from "react";

/** Evento do Chrome, Edge e Samsung Internet que permite abrir o pedido de instalação do app. */
interface PedidoInstalacao extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

declare global {
  interface Window {
    /** Guardado pelo script do layout, caso o evento chegue antes de a página ficar interativa. */
    __pedidoInstalacao?: PedidoInstalacao | null;
  }
}

type Situacao = "carregando" | "pronto" | "ios" | "manual" | "instalado";

function situacaoInicial(): Situacao {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return "instalado";
  if (window.__pedidoInstalacao) return "pronto";
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  return ios ? "ios" : "manual";
}

/** Botão "Instalar aplicativo": usa o pedido nativo do navegador e, onde não existe (iPhone), mostra o passo a passo. */
export function InstalarApp({ compacto = false }: { compacto?: boolean }) {
  const [situacao, setSituacao] = useState<Situacao>("carregando");
  const [ajuda, setAjuda] = useState(false);

  useEffect(() => {
    const ler = () => setSituacao(situacaoInicial());
    ler();
    const aoPedir = (e: Event) => {
      e.preventDefault();
      window.__pedidoInstalacao = e as PedidoInstalacao;
      setSituacao("pronto");
    };
    const aoInstalar = () => {
      window.__pedidoInstalacao = null;
      setSituacao("instalado");
      setAjuda(false);
    };
    window.addEventListener("beforeinstallprompt", aoPedir);
    window.addEventListener("appinstalled", aoInstalar);
    return () => {
      window.removeEventListener("beforeinstallprompt", aoPedir);
      window.removeEventListener("appinstalled", aoInstalar);
    };
  }, []);

  async function instalar() {
    const pedido = window.__pedidoInstalacao;
    if (situacao === "pronto" && pedido) {
      await pedido.prompt();
      const { outcome } = await pedido.userChoice;
      // O navegador só deixa usar o pedido uma vez.
      window.__pedidoInstalacao = null;
      setSituacao(outcome === "accepted" ? "instalado" : situacaoInicial());
      return;
    }
    setAjuda((a) => !a);
  }

  if (situacao === "instalado") {
    return (
      <p className="instalar-ok">
        <span aria-hidden="true">✓</span> {compacto ? "App instalado" : "Aplicativo instalado neste aparelho"}
      </p>
    );
  }

  return (
    <div className={compacto ? "instalar instalar-compacto" : "instalar"}>
      <button type="button" className={compacto ? "botao-instalar-mini" : "botao-instalar"} onClick={instalar} aria-expanded={situacao === "pronto" ? undefined : ajuda}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M12 3v12m0 0l-5-5m5 5l5-5M5 20h14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {compacto ? "Instalar app" : "Instalar aplicativo"}
      </button>
      {ajuda ? (
        <div className="instalar-ajuda" role="note">
          {situacao === "ios" ? (
            <ol>
              <li>
                Abra o site no <b>Safari</b>.
              </li>
              <li>
                Toque em <b>Compartilhar</b> <span aria-hidden="true">(□↑)</span>.
              </li>
              <li>
                Escolha <b>Adicionar à Tela de Início</b> e toque em <b>Adicionar</b>.
              </li>
            </ol>
          ) : (
            <ol>
              <li>
                Abra o menu do navegador <span aria-hidden="true">(⋮ ou ⋯)</span>.
              </li>
              <li>
                Escolha <b>Instalar aplicativo</b> ou <b>Adicionar à tela inicial</b>.
              </li>
              <li>No computador, também aparece um ícone de instalar na barra de endereço (Chrome e Edge).</li>
            </ol>
          )}
        </div>
      ) : null}
    </div>
  );
}
