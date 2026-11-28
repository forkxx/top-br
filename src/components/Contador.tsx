"use client";

import { useEffect, useRef, useState } from "react";

const DURACAO = 900;

/**
 * Número que conta até o valor quando aparece na tela, como placar de transmissão.
 * O HTML estático (e a primeira renderização no navegador) já traz o valor final, então
 * não há diferença de hidratação e quem está sem JavaScript vê o número certo.
 * Com "reduzir movimento" ligado no sistema, o número aparece direto.
 */
export function Contador({
  valor,
  prefixo = "",
  sufixo = "",
  className,
}: {
  valor: number;
  prefixo?: string;
  sufixo?: string;
  className?: string;
}) {
  const [exibido, setExibido] = useState(valor);
  const el = useRef<HTMLSpanElement>(null);
  // Último número mostrado e se já houve uma contagem (a primeira sai do zero).
  const atual = useRef(valor);
  const contou = useRef(false);

  useEffect(() => {
    const de = contou.current ? atual.current : 0;
    const mostrar = (n: number) => {
      atual.current = n;
      setExibido(n);
    };
    const alvo = el.current;
    if (!alvo || de === valor || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      contou.current = true;
      mostrar(valor);
      return;
    }
    let quadro = 0;
    let inicio = 0;
    const passo = (t: number) => {
      if (!inicio) inicio = t;
      const p = Math.min(1, (t - inicio) / DURACAO);
      const suave = 1 - Math.pow(1 - p, 3);
      mostrar(Math.round(de + (valor - de) * suave));
      if (p < 1) quadro = requestAnimationFrame(passo);
    };
    const comecar = () => {
      contou.current = true;
      mostrar(de);
      quadro = requestAnimationFrame(passo);
    };
    // A primeira contagem espera o número entrar na tela; as seguintes (troca de período) são na hora.
    if (contou.current || typeof IntersectionObserver === "undefined") {
      comecar();
      return () => cancelAnimationFrame(quadro);
    }
    const obs = new IntersectionObserver((itens) => {
      if (itens.some((i) => i.isIntersecting)) {
        obs.disconnect();
        comecar();
      }
    });
    obs.observe(alvo);
    return () => {
      obs.disconnect();
      cancelAnimationFrame(quadro);
    };
  }, [valor]);

  return (
    <span ref={el} className={className}>
      <span aria-hidden="true">{`${prefixo}${exibido}${sufixo}`}</span>
      <span className="sr-only">{`${prefixo}${valor}${sufixo}`}</span>
    </span>
  );
}
