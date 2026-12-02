"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/ui/Logo";
import {
  FiBox,
  FiBriefcase,
  FiSettings,
  FiMenu,
  FiChevronLeft,
  FiChevronDown,
  FiMessageCircle,
  FiClock,
} from "react-icons/fi";

const menuItems = [
  {
    name: "Marmitex",
    path: "/marmitex",
    icon: FiBox,
    submenu: [{ name: "Cardápio", path: "/marmitex/cardapio", icon: FiBox }],
  },
];

const settingsItems = [
  { name: "Dados da empresa", path: "/settings/company", icon: FiBriefcase },
  { name: "Funcionamento", path: "/settings/funcionamento", icon: FiClock },
  { name: "WhatsApp", path: "/settings/whatsapp", icon: FiMessageCircle },
];

/**
 * Componente de barra lateral (Sidebar) do painel Marmix.
 *
 * Funcionalidades principais:
 * - Expansão temporária ao passar o mouse (hover) e recolhimento ao sair,
 *   exceto quando o estado fixo (`isPinned`) está ativo.
 * - Persistência do estado fixo no `localStorage` (`marmix_sidebar_pinned`).
 * - Ícones ancorados em slot fixo de 44x44px para evitar arrasto lateral
 *   durante a transição de largura (`w-20` <-> `w-64`).
 * - Balão informativo (tooltip) renderizado fora do `<aside>` com `position: fixed`,
 *   alinhado verticalmente ao botão e deslocado 14px à direita da borda do menu.
 *
 * @param {Object} props
 * @param {boolean} [props.isExpanded] - Controla externamente se o menu deve ficar fixado aberto.
 * @param {Function} [props.toggleSidebar] - Callback opcional disparado ao alternar o estado fixo.
 */
export function Sidebar({ isExpanded, toggleSidebar }) {
  const pathname = usePathname();

  // Referências DOM para calcular a borda direita real do menu e o centro do botão
  const asideRef = useRef(null);
  const btnRef = useRef(null);

  // Controla expansão temporária via hover quando o menu não está fixado
  const [isHovered, setIsHovered] = useState(false);
  const [isSettingsHovered, setIsSettingsHovered] = useState(false);
  const [isSettingsSubmenuOpen, setIsSettingsSubmenuOpen] = useState(null); // null = auto, true = forced open, false = forced closed
  const [isMarmitexHovered, setIsMarmitexHovered] = useState(false);
  const [isMarmitexSubmenuOpen, setIsMarmitexSubmenuOpen] = useState(null); // null = auto, true = forced open, false = forced closed

  // Controla se o menu permanece aberto mesmo após tirar o mouse
  const [isPinned, setIsPinned] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("marmix_sidebar_pinned") === "true";
    }
    return false;
  });

  // Estado do balão informativo (visibilidade e coordenadas fixed na viewport)
  const [tooltip, setTooltip] = useState({
    visible: false,
    top: 0,
    left: 0,
  });

  // Sincroniza estado fixo caso o componente pai passe `isExpanded`
  useEffect(() => {
    if (typeof isExpanded === "boolean") {
      setIsPinned(isExpanded);
    }
  }, [isExpanded]);

  // Salva a preferência de menu fixo no navegador
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("marmix_sidebar_pinned", String(isPinned));
    }
  }, [isPinned]);

  // Menu fica visualmente expandido se estiver fixado OU em hover
  const showExpanded = isPinned || isHovered;
  const isSettingsActive = pathname.startsWith("/settings");
  const isMarmitexActive = pathname.startsWith("/marmitex");

  // Submenu visibility logic:
  // - isSettingsSubmenuOpen === null (auto): show on active route OR hover
  // - isSettingsSubmenuOpen === true (forced open): always show
  // - isSettingsSubmenuOpen === false (forced closed): show ONLY on hover (not on active route)
  const showSettingsSubmenu =
    isSettingsSubmenuOpen === true ||
    (isSettingsSubmenuOpen === null &&
      (isSettingsActive || isSettingsHovered)) ||
    (isSettingsSubmenuOpen === false && isSettingsHovered);

  // Same logic for Marmitex
  const showMarmitexSubmenu =
    isMarmitexSubmenuOpen === true ||
    (isMarmitexSubmenuOpen === null &&
      (isMarmitexActive || isMarmitexHovered)) ||
    (isMarmitexSubmenuOpen === false && isMarmitexHovered);

  /**
   * Calcula onde o balão deve aparecer na tela:
   * - `top`: centro vertical exato do botão de alternar/fixar.
   * - `left`: fora da borda direita do `<aside>` (+14px), acompanhando dinamicamente
   *   a largura do menu (80px recolhido ou 256px expandido) sem cobrir o botão
   *   e sem ser cortado pelo `overflow-x-hidden` do `<aside>`.
   */
  const updateTooltipPosition = useCallback(() => {
    if (!btnRef.current) return;
    const btnRect = btnRef.current.getBoundingClientRect();
    const asideRight = asideRef.current
      ? asideRef.current.getBoundingClientRect().right
      : btnRect.right;

    setTooltip((prev) => ({
      ...prev,
      top: btnRect.top + btnRect.height / 2,
      left: Math.max(btnRect.right + 14, asideRight + 14),
    }));
  }, []);

  // Acompanha a mudança de largura durante a animação (300ms), redimensionamento e scroll
  useEffect(() => {
    if (!tooltip.visible) return;

    updateTooltipPosition();
    const interval = setInterval(updateTooltipPosition, 16);
    const timeout = setTimeout(() => clearInterval(interval), 350);

    window.addEventListener("resize", updateTooltipPosition);
    window.addEventListener("scroll", updateTooltipPosition, true);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
      window.removeEventListener("resize", updateTooltipPosition);
      window.removeEventListener("scroll", updateTooltipPosition, true);
    };
  }, [tooltip.visible, showExpanded, updateTooltipPosition]);

  const handleMouseEnterSidebar = () => {
    setIsHovered(true);
  };

  const handleMouseLeaveSidebar = () => {
    setIsHovered(false);
  };

  const handleTogglePin = () => {
    const nextPinned = !isPinned;
    setIsPinned(nextPinned);

    if (!nextPinned) {
      setIsHovered(false);
    }

    if (typeof toggleSidebar === "function") {
      toggleSidebar(nextPinned);
    }
  };

  // Exibe o balão ao entrar com o mouse no botão de fixar/alternar
  const handleBtnMouseEnter = () => {
    if (!btnRef.current) return;
    const btnRect = btnRef.current.getBoundingClientRect();
    const asideRight = asideRef.current
      ? asideRef.current.getBoundingClientRect().right
      : btnRect.right;

    setTooltip({
      visible: true,
      top: btnRect.top + btnRect.height / 2,
      left: Math.max(btnRect.right + 14, asideRight + 14),
    });
  };

  // Esconde o balão ao sair com o mouse do botão
  const handleBtnMouseLeave = () => {
    setTooltip((prev) => ({ ...prev, visible: false }));
  };

  const tooltipText = isPinned
    ? "Menu fixo — clique para desafixar"
    : "Fixar menu aberto";

  return (
    <>
      <aside
        ref={asideRef}
        onMouseEnter={handleMouseEnterSidebar}
        onMouseLeave={handleMouseLeaveSidebar}
        className={`bg-[#1e2530] border-r border-[#273142] flex flex-col h-screen shadow-2xl overflow-x-hidden flex-shrink-0 select-none will-change-[width] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          showExpanded
            ? "w-64 max-[560px]:fixed max-[560px]:left-0 max-[560px]:top-0 max-[560px]:z-50"
            : "w-20"
        }`}
      >
        {/* HEADER: Logotipo e Botão Fixar / Alternar */}
        <div className="h-16 flex items-center px-[18px] border-b border-[#273142]/60 flex-shrink-0">
          <div
            className={`flex items-center overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              showExpanded
                ? "max-w-[175px] opacity-100 translate-x-0 mr-2"
                : "max-w-0 opacity-0 -translate-x-2 mr-0 pointer-events-none"
            }`}
          >
            <div className="whitespace-nowrap">
              <Logo
                href="/dashboard"
                fontSize="1rem"
                textColor="white"
                iconSize="h-10"
              />
            </div>
          </div>

          <button
            ref={btnRef}
            type="button"
            onClick={handleTogglePin}
            onMouseEnter={handleBtnMouseEnter}
            onMouseLeave={handleBtnMouseLeave}
            aria-pressed={isPinned}
            aria-label={tooltipText}
            className={`w-11 h-11 flex items-center justify-center rounded-xl transition-colors duration-200 cursor-pointer flex-shrink-0 ml-auto ${
              isPinned
                ? "bg-[#273142] text-[#e87731]"
                : "text-gray-400 hover:bg-[#273142] hover:text-[#e87731]"
            }`}
          >
            {showExpanded ? (
              <FiChevronLeft className="w-5 h-5 flex-shrink-0" />
            ) : (
              <FiMenu className="w-5 h-5 flex-shrink-0" />
            )}
          </button>
        </div>

        {/* NAV LINKS */}
        <nav className="flex-1 overflow-y-auto py-3 flex flex-col gap-1 custom-scrollbar overflow-x-hidden">
          {menuItems.map((item) => {
            const isActive =
              pathname === item.path || pathname.startsWith(`${item.path}/`);
            const IconComponent = item.icon;
            const hasSubmenu = item.submenu && item.submenu.length > 0;

            // For items with submenu, check if any submenu item is active
            const isSubmenuActive =
              hasSubmenu &&
              item.submenu.some(
                (sub) =>
                  pathname === sub.path || pathname.startsWith(`${sub.path}/`),
              );

            return (
              <div
                key={item.path}
                className="relative w-full px-[18px]"
                onMouseEnter={() => hasSubmenu && setIsMarmitexHovered(true)}
                onMouseLeave={() => hasSubmenu && setIsMarmitexHovered(false)}
              >
                {hasSubmenu ? (
                  <>
                    {(isActive || isSubmenuActive) && (
                      <div className="absolute left-0 top-5 h-7 w-1 -translate-y-1/2 rounded-r-full bg-[#e87731] transition-all duration-200" />
                    )}
                    <button
                      type="button"
                      aria-expanded={showExpanded && showMarmitexSubmenu}
                      aria-controls={`submenu-${item.path}`}
                      title={!showExpanded ? item.name : undefined}
                      onClick={() =>
                        setIsMarmitexSubmenuOpen((current) => {
                          if (current === null) return true; // auto -> forced open
                          if (current === true) return false; // forced open -> forced closed
                          return null; // forced closed -> auto
                        })
                      }
                      className={`relative flex items-center h-11 rounded-xl flex-shrink-0 overflow-hidden group transition-[width,background-color,color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        showExpanded ? "w-full" : "w-11"
                      } ${
                        isActive || isSubmenuActive
                          ? "bg-[#273142] text-white font-semibold shadow-sm"
                          : "text-gray-400 hover:bg-[#273142]/50 hover:text-gray-200 font-medium"
                      }`}
                    >
                      <span className="w-11 h-11 flex items-center justify-center flex-shrink-0">
                        <IconComponent
                          className={`w-5 h-5 transition-colors duration-200 ${
                            isActive || isSubmenuActive
                              ? "text-[#e87731]"
                              : "text-gray-400 group-hover:text-gray-200"
                          }`}
                        />
                      </span>

                      <span
                        className={`ml-2 pr-3 text-[0.875rem] whitespace-nowrap transition-[opacity,transform] duration-200 ease-out ${
                          showExpanded
                            ? "opacity-100 translate-x-0"
                            : "opacity-0 -translate-x-2 pointer-events-none select-none"
                        }`}
                      >
                        {item.name}
                      </span>

                      {showExpanded && (
                        <FiChevronDown
                          className={`mr-3 h-4 w-4 flex-shrink-0 transition-transform ${
                            showMarmitexSubmenu ? "rotate-180" : ""
                          }`}
                        />
                      )}
                    </button>
                    {showExpanded && showMarmitexSubmenu && (
                      <div
                        id={`submenu-${item.path}`}
                        className="ml-5 mt-1 flex flex-col gap-1 border-l border-[#3a4659] pl-2"
                      >
                        {item.submenu.map((subItem) => {
                          const isSubActive =
                            pathname === subItem.path ||
                            pathname.startsWith(`${subItem.path}/`);
                          const SubIconComponent = subItem.icon;

                          return (
                            <Link
                              key={subItem.path}
                              href={subItem.path}
                              aria-current={isSubActive ? "page" : undefined}
                              className={`flex min-h-9 items-center gap-2 rounded-lg px-2 text-xs transition-colors ${
                                isSubActive
                                  ? "bg-[#303b4e] font-semibold text-white"
                                  : "text-gray-400 hover:bg-[#273142]/70 hover:text-gray-100"
                              }`}
                            >
                              <SubIconComponent
                                className={`h-3.5 w-3.5 flex-shrink-0 ${
                                  isSubActive ? "text-[#e87731]" : ""
                                }`}
                              />
                              <span className="truncate">{subItem.name}</span>
                            </Link>
                          );
                        })}
                      </div>
                    )}{" "}
                  </>
                ) : (
                  <Link
                    href={item.path}
                    title={!showExpanded ? item.name : undefined}
                    className={`relative flex items-center h-11 rounded-xl flex-shrink-0 overflow-hidden group transition-[width,background-color,color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      showExpanded ? "w-full" : "w-11"
                    } ${
                      isActive
                        ? "bg-[#273142] text-white font-semibold shadow-sm"
                        : "text-gray-400 hover:bg-[#273142]/50 hover:text-gray-200 font-medium"
                    }`}
                  >
                    <span className="w-11 h-11 flex items-center justify-center flex-shrink-0">
                      <IconComponent
                        className={`w-5 h-5 transition-colors duration-200 ${
                          isActive
                            ? "text-[#e87731]"
                            : "text-gray-400 group-hover:text-gray-200"
                        }`}
                      />
                    </span>

                    <span
                      className={`ml-2 pr-3 text-[0.875rem] whitespace-nowrap transition-[opacity,transform] duration-200 ease-out ${
                        showExpanded
                          ? "opacity-100 translate-x-0"
                          : "opacity-0 -translate-x-2 pointer-events-none select-none"
                      }`}
                    >
                      {item.name}
                    </span>
                  </Link>
                )}
              </div>
            );
          })}

          <div
            className="relative w-full px-[18px]"
            onMouseEnter={() => setIsSettingsHovered(true)}
            onMouseLeave={() => setIsSettingsHovered(false)}
            onFocus={() => setIsSettingsHovered(true)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setIsSettingsHovered(false);
              }
            }}
          >
            {isSettingsActive && (
              <div className="absolute left-0 top-5 h-7 w-1 -translate-y-1/2 rounded-r-full bg-[#e87731]" />
            )}
            <button
              type="button"
              aria-expanded={showExpanded && showSettingsSubmenu}
              aria-controls="settings-submenu"
              title={!showExpanded ? "Configurações" : undefined}
              onClick={() =>
                setIsSettingsSubmenuOpen((current) => {
                  if (current === null) return true; // auto -> forced open
                  if (current === true) return false; // forced open -> forced closed
                  return null; // forced closed -> auto
                })
              }
              className={`relative flex h-11 flex-shrink-0 items-center overflow-hidden rounded-xl transition-[width,background-color,color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                showExpanded ? "w-full" : "w-11"
              } ${
                isSettingsActive
                  ? "bg-[#273142] font-semibold text-white shadow-sm"
                  : "font-medium text-gray-400 hover:bg-[#273142]/50 hover:text-gray-200"
              }`}
            >
              <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center">
                <FiSettings
                  className={`h-5 w-5 ${
                    isSettingsActive ? "text-[#e87731]" : "text-gray-400"
                  }`}
                />
              </span>
              <span
                className={`ml-2 flex-1 whitespace-nowrap pr-1 text-left text-[0.875rem] transition-[opacity,transform] duration-200 ease-out ${
                  showExpanded
                    ? "translate-x-0 opacity-100"
                    : "pointer-events-none -translate-x-2 select-none opacity-0"
                }`}
              >
                Configurações
              </span>
              {showExpanded && (
                <FiChevronDown
                  className={`mr-3 h-4 w-4 flex-shrink-0 transition-transform ${
                    showSettingsSubmenu ? "rotate-180" : ""
                  }`}
                />
              )}
            </button>

            {showExpanded && showSettingsSubmenu && (
              <div
                id="settings-submenu"
                className="ml-5 mt-1 flex flex-col gap-1 border-l border-[#3a4659] pl-2"
              >
                {settingsItems.map((item) => {
                  const isActive =
                    pathname === item.path ||
                    pathname.startsWith(`${item.path}/`);
                  const IconComponent = item.icon;

                  return (
                    <Link
                      key={item.path}
                      href={item.path}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex min-h-9 items-center gap-2 rounded-lg px-2 text-xs transition-colors ${
                        isActive
                          ? "bg-[#303b4e] font-semibold text-white"
                          : "text-gray-400 hover:bg-[#273142]/70 hover:text-gray-100"
                      }`}
                    >
                      <IconComponent
                        className={`h-3.5 w-3.5 flex-shrink-0 ${
                          isActive ? "text-[#e87731]" : ""
                        }`}
                      />
                      <span className="truncate">{item.name}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </nav>
      </aside>

      {/*
        BALÃO INFORMATIVO (TOOLTIP):
        Renderizado fora do `<aside>` (com `position: fixed`) para não ser cortado pelo
        `overflow-x-hidden` da barra lateral.
        - Posição horizontal (`left`): fica 14px à direita da borda do menu, acompanhando
          se o menu está recolhido (`80px`) ou expandido (`256px`).
        - Posição vertical (`top`): centralizado na altura do botão de fixar/alternar.
      */}
      {tooltip.visible && (
        <div
          role="tooltip"
          style={{
            top: `${tooltip.top}px`,
            left: `${tooltip.left}px`,
          }}
          className="fixed z-[999] -translate-y-1/2 pointer-events-none flex items-center gap-2 whitespace-nowrap rounded-xl border border-[#3a4963] bg-[#273142] px-3.5 py-2 text-xs font-medium text-gray-100 shadow-2xl transition-opacity duration-150"
        >
          {/* Seta / pontinha na borda esquerda apontando para o ícone do menu */}
          <span
            aria-hidden="true"
            className="absolute -left-1.5 top-1/2 -translate-y-1/2 h-3 w-3 rotate-45 rounded-[2px] border-l border-b border-[#3a4963] bg-[#273142]"
          />

          <span
            className={`h-2 w-2 rounded-full flex-shrink-0 ${
              isPinned ? "bg-[#e87731]" : "bg-gray-400"
            }`}
          />
          <span>{tooltipText}</span>
        </div>
      )}
    </>
  );
}
