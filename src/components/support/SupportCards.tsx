import React, { useState } from 'react';
import { Copy, Check, ExternalLink, Smartphone, ArrowLeft } from 'lucide-react';
import logo from '../../assets/logo.webp';
import instapayQr from '../../assets/instapay-qr.jpg';
import etisalatLogo from '../../assets/etisalat-cash.png';

export const SupportCards: React.FC = () => {
  const [copiedIPA, setCopiedIPA] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [revealName, setRevealName] = useState(false);

  const ipaAddress = 'kamelelmorsy2004@instapay';
  const instapayLink = 'https://ipn.eg/S/kamelelmorsy2004/instapay/05NrxU';
  const cashNumber = '01131281980';

  const logoSrc =
    typeof logo === 'object' && logo !== null && 'src' in logo
      ? (logo as { src: string }).src
      : (logo as unknown as string);

  const qrSrc =
    typeof instapayQr === 'object' && instapayQr !== null && 'src' in instapayQr
      ? (instapayQr as { src: string }).src
      : (instapayQr as unknown as string);

  const etisalatSrc =
    typeof etisalatLogo === 'object' && etisalatLogo !== null && 'src' in etisalatLogo
      ? (etisalatLogo as { src: string }).src
      : (etisalatLogo as unknown as string);

  const handleCopyIPA = async () => {
    try {
      await navigator.clipboard.writeText(ipaAddress);
      setCopiedIPA(true);
      setTimeout(() => setCopiedIPA(false), 2000);
    } catch {
      setCopiedIPA(true);
      setTimeout(() => setCopiedIPA(false), 2000);
    }
  };

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(cashNumber);
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 2000);
    } catch {
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 2000);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-2.5 sm:px-4 py-6 sm:py-10 flex flex-col items-center">
      {/* Back button */}
      <div className="w-full flex items-center mb-6 sm:mb-8">
        <a
          href="/"
          className="inline-flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text)] transition-colors p-0 bg-transparent border-0 outline-none"
        >
          <ArrowLeft size={16} />
          <span>Back to Fetchly</span>
        </a>
      </div>

      {/* Header */}
      <div className="flex flex-col items-center text-center mb-8 sm:mb-14 px-2">
        <div className="relative mb-3 sm:mb-4 group">
          <div className="absolute inset-0 rounded-full bg-[var(--accent)]/20 blur-xl scale-125 pointer-events-none" />
          <img
            src={logoSrc}
            alt="Fetchly Logo"
            className="w-12 h-12 sm:w-20 sm:h-20 object-contain relative z-10 transition-transform duration-300 group-hover:scale-105"
          />
        </div>

        <h1 className="text-xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)] mb-2 sm:mb-3 font-sans">
          Support <span className="text-[var(--accent)]">Our Project</span>
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-muted)] max-w-lg leading-relaxed">
          Your support helps us keep this service free for everyone. Thank you for being awesome!
        </p>
      </div>

      {/* Payment methods: Directly on screen (no cards, no shadows) */}
      <div className="w-full grid grid-cols-2 gap-4 sm:gap-14 mb-8 sm:mb-12 items-stretch">
        {/* Column 1: InstaPay */}
        <div className="flex flex-col items-center text-center justify-between py-1 sm:py-2">
          <div className="w-full flex flex-col items-center">
            <h2 className="text-xs sm:text-xl font-bold text-[var(--text)] mb-0.5 sm:mb-1 leading-snug">
              Donate with InstaPay
            </h2>
            <p className="text-[10px] sm:text-xs text-[var(--text-muted)] mb-3 sm:mb-6 leading-tight">
              Scan QR code or use Instant Payment Address (IPA)
            </p>

            {/* QR Code Container */}
            <div className="w-full max-w-[130px] sm:max-w-[210px] bg-white p-1.5 sm:p-3 rounded-xl sm:rounded-2xl border border-[var(--border)]/70 mb-2.5 sm:mb-4 flex flex-col items-center shadow-sm">
              <img
                src={qrSrc}
                alt="InstaPay QR Code"
                className="w-full h-auto object-contain rounded-lg"
              />
            </div>

            {/* IPA Address Text */}
            <div className="w-full py-1 sm:py-2 mb-2 sm:mb-4">
              <span className="text-[10px] sm:text-[13px] font-mono text-[var(--text)] font-semibold break-all select-all leading-tight">
                {ipaAddress}
              </span>
            </div>
          </div>

          <div className="w-full max-w-[260px] flex flex-col items-center">
            {/* Copy Button */}
            <button
              type="button"
              onClick={handleCopyIPA}
              className={`w-full py-2 sm:py-2.5 px-2 sm:px-6 rounded-full text-[11px] sm:text-sm font-semibold flex items-center justify-center gap-1.5 sm:gap-2 transition-all duration-150 cursor-pointer ${
                copiedIPA
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : 'bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200'
              }`}
            >
              {copiedIPA ? (
                <>
                  <Check size={14} className="text-emerald-400 shrink-0" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy size={14} className="shrink-0" />
                  <span>Copy IPA</span>
                </>
              )}
            </button>

            {/* Divider */}
            <div className="w-full flex items-center my-2 sm:my-3.5 text-[10px] sm:text-xs text-[var(--text-muted)] font-mono">
              <div className="flex-1 border-t border-[var(--border)]/40" />
              <span className="px-2 sm:px-3 opacity-60">or</span>
              <div className="flex-1 border-t border-[var(--border)]/40" />
            </div>

            {/* Open InstaPay Button */}
            <a
              href={instapayLink}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2 sm:py-2.5 px-2 sm:px-6 rounded-full bg-[#5C2D91] hover:bg-[#6b35a8] text-white text-[11px] sm:text-sm font-semibold flex items-center justify-center gap-1.5 sm:gap-2 transition-all shadow-md active:scale-98"
            >
              <ExternalLink size={14} className="shrink-0" />
              <span>Open InstaPay</span>
            </a>
          </div>
        </div>

        {/* Column 2: Etisalat Cash */}
        <div className="flex flex-col items-center text-center justify-between py-1 sm:py-2">
          <div className="w-full flex flex-col items-center">
            <h2 className="text-xs sm:text-xl font-bold text-[var(--text)] mb-0.5 sm:mb-1 leading-snug">
              Donate with Etisalat Cash
            </h2>
            <p className="text-[10px] sm:text-xs text-[var(--text-muted)] mb-3 sm:mb-6 leading-tight">
              Transfer directly to mobile wallet number
            </p>

            {/* Wallet Container */}
            <div className="w-full flex-1 flex flex-col items-center justify-center mb-2.5 sm:mb-4 py-1 sm:py-2">
              <img
                src={etisalatSrc}
                alt="e& Egypt"
                className="w-10 h-10 sm:w-20 sm:h-20 object-contain rounded-xl sm:rounded-2xl mb-2 sm:mb-4 shadow-sm"
              />

              <span className="text-[9px] sm:text-[11px] uppercase tracking-wider text-[var(--text-muted)] font-semibold mb-0.5 sm:mb-1">
                WALLET NUMBER
              </span>

              <span className="text-sm sm:text-3xl font-extrabold font-mono text-[var(--text)] tracking-wider mb-1 sm:mb-2 select-all leading-tight">
                {cashNumber}
              </span>

              <span
                onClick={() => setRevealName(!revealName)}
                className={`text-[10px] sm:text-xs text-[var(--text-muted)] mb-0.5 sm:mb-1 transition-all duration-200 select-none cursor-pointer ${
                  revealName ? 'blur-none' : 'blur-[5px] hover:blur-none'
                }`}
                title="Click or hover to reveal"
              >
                Kamal El Morsy
              </span>

              <span className="text-[9px] sm:text-[11px] text-[var(--text-muted)]/75 mt-0.5 sm:mt-1 max-w-[260px] leading-tight">
                Accepts transfers from all mobile wallets & banking apps
              </span>
            </div>
          </div>

          <div className="w-full max-w-[260px] flex flex-col items-center">
            {/* Copy Button */}
            <button
              type="button"
              onClick={handleCopyPhone}
              className={`w-full py-2 sm:py-2.5 px-2 sm:px-6 rounded-full text-[11px] sm:text-sm font-semibold flex items-center justify-center gap-1.5 sm:gap-2 transition-all duration-150 cursor-pointer ${
                copiedPhone
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : 'bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200'
              }`}
            >
              {copiedPhone ? (
                <>
                  <Check size={14} className="text-emerald-400 shrink-0" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy size={14} className="shrink-0" />
                  <span>Copy Number</span>
                </>
              )}
            </button>

            {/* Divider */}
            <div className="w-full flex items-center my-2 sm:my-3.5 text-[10px] sm:text-xs text-[var(--text-muted)] font-mono">
              <div className="flex-1 border-t border-[var(--border)]/40" />
              <span className="px-2 sm:px-3 opacity-60">or</span>
              <div className="flex-1 border-t border-[var(--border)]/40" />
            </div>

            {/* Dial Button */}
            <a
              href={`tel:${cashNumber}`}
              className="w-full py-2 sm:py-2.5 px-2 sm:px-6 rounded-full bg-[#E10600] hover:bg-[#c70500] text-white text-[11px] sm:text-sm font-semibold flex items-center justify-center gap-1.5 sm:gap-2 transition-all shadow-md active:scale-98"
            >
              <Smartphone size={14} className="shrink-0" />
              <span>Send via Cash</span>
            </a>
          </div>
        </div>
      </div>

      {/* Bottom Appreciation Banner */}
      <div className="w-full text-center pt-2 sm:pt-4 flex flex-col items-center">
        <p className="text-xs text-[var(--text-muted)]">
          Thank you for your support!
        </p>
      </div>
    </div>
  );
};

export default SupportCards;
