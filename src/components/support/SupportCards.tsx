import React, { useState } from 'react';
import { Copy, Check, ExternalLink, Smartphone, ArrowLeft } from 'lucide-react';
import logo from '../../assets/logo.webp';
import instapayQr from '../../assets/instapay-qr.jpg';
import etisalatLogo from '../../assets/etisalat-cash.png';

export const SupportCards: React.FC = () => {
  const [copiedIPA, setCopiedIPA] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);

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
    <div className="w-full max-w-4xl mx-auto px-4 py-6 sm:py-10 flex flex-col items-center">
      {/* Back button (Clean, transparent, no borders) */}
      <div className="w-full flex items-center mb-8">
        <a
          href="/"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text)] transition-colors p-0 bg-transparent border-0 outline-none"
        >
          <ArrowLeft size={16} />
          <span>Back to Fetchly</span>
        </a>
      </div>

      {/* Header Section: Fetchly Logo (without background) + Title */}
      <div className="flex flex-col items-center text-center mb-10 sm:mb-12">
        <div className="relative mb-4 group">
          <div className="absolute inset-0 rounded-full bg-[var(--accent)]/20 blur-xl scale-125 pointer-events-none" />
          <img
            src={logoSrc}
            alt="Fetchly Logo"
            className="w-16 h-16 sm:w-20 sm:h-20 object-contain relative z-10 transition-transform duration-300 group-hover:scale-105"
          />
        </div>

        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)] mb-3 font-sans">
          Support <span className="text-[var(--accent)]">Our Project</span>
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-muted)] max-w-lg leading-relaxed">
          Your support helps us keep this service free for everyone. Thank you for being awesome! ❤️
        </p>
      </div>

      {/* Cards Grid: InstaPay & Etisalat Cash (Clean, soft shadows, no unnecessary inner borders) */}
      <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 mb-10">
        {/* Card 1: InstaPay */}
        <div className="rounded-3xl bg-[var(--surface)] p-6 sm:p-8 flex flex-col items-center text-center shadow-xl hover:shadow-2xl transition-all duration-200">
          <h2 className="text-lg sm:text-xl font-bold text-[var(--text)] mb-1">
            Donate with InstaPay
          </h2>
          <p className="text-xs text-[var(--text-muted)] mb-6">
            Scan QR code or use Instant Payment Address (IPA)
          </p>

          {/* QR Code Container */}
          <div className="w-full max-w-[210px] bg-white p-3 rounded-2xl shadow-sm mb-4 flex flex-col items-center">
            <img
              src={qrSrc}
              alt="InstaPay QR Code"
              className="w-full h-auto object-contain rounded-lg"
            />
          </div>

          {/* IPA Address Text */}
          <div className="w-full py-2 mb-4">
            <span className="text-xs sm:text-[13px] font-mono text-[var(--text)] font-semibold break-all select-all">
              {ipaAddress}
            </span>
          </div>

          {/* Action 1: Copy IPA Button */}
          <button
            type="button"
            onClick={handleCopyIPA}
            className={`w-full py-2.5 px-6 rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer ${
              copiedIPA
                ? 'bg-emerald-500/20 text-emerald-400'
                : 'bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200'
            }`}
          >
            {copiedIPA ? (
              <>
                <Check size={15} className="text-emerald-400" />
                <span>Copied IPA!</span>
              </>
            ) : (
              <>
                <Copy size={15} />
                <span>Copy IPA</span>
              </>
            )}
          </button>

          {/* Divider "or" */}
          <div className="w-full flex items-center my-3.5 text-xs text-[var(--text-muted)] font-mono">
            <div className="flex-1 border-t border-[var(--border)]/40" />
            <span className="px-3 opacity-60">or</span>
            <div className="flex-1 border-t border-[var(--border)]/40" />
          </div>

          {/* Action 2: Open InstaPay Link Button */}
          <a
            href={instapayLink}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 px-6 rounded-full bg-[#5C2D91] hover:bg-[#6b35a8] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-md active:scale-98"
          >
            <ExternalLink size={15} />
            <span>Open InstaPay</span>
          </a>
        </div>

        {/* Card 2: Etisalat Cash */}
        <div className="rounded-3xl bg-[var(--surface)] p-6 sm:p-8 flex flex-col items-center text-center shadow-xl hover:shadow-2xl transition-all duration-200">
          <h2 className="text-lg sm:text-xl font-bold text-[var(--text)] mb-1">
            Donate with Etisalat Cash
          </h2>
          <p className="text-xs text-[var(--text-muted)] mb-6">
            Transfer directly to mobile wallet number
          </p>

          {/* Logo & Wallet Number Container (Borderless) */}
          <div className="w-full flex-1 flex flex-col items-center justify-center mb-4 py-2">
            <img
              src={etisalatSrc}
              alt="e& Egypt"
              className="w-16 h-16 sm:w-20 sm:h-20 object-contain rounded-2xl mb-4 shadow-sm"
            />

            <span className="text-[11px] uppercase tracking-wider text-[var(--text-muted)] font-semibold mb-1">
              WALLET NUMBER
            </span>

            <span className="text-2xl sm:text-3xl font-extrabold font-mono text-[var(--text)] tracking-wider mb-2 select-all">
              {cashNumber}
            </span>

            <span className="text-xs text-[var(--text-muted)] mb-1">
              Kamal El Morsy
            </span>

            <span className="text-[11px] text-[var(--text-muted)]/75 mt-1 max-w-[260px] leading-tight">
              Accepts transfers from all mobile wallets & banking apps
            </span>
          </div>

          {/* Action 1: Copy Number Button */}
          <button
            type="button"
            onClick={handleCopyPhone}
            className={`w-full py-2.5 px-6 rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer ${
              copiedPhone
                ? 'bg-emerald-500/20 text-emerald-400'
                : 'bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200'
            }`}
          >
            {copiedPhone ? (
              <>
                <Check size={15} className="text-emerald-400" />
                <span>Copied Number!</span>
              </>
            ) : (
              <>
                <Copy size={15} />
                <span>Copy Number</span>
              </>
            )}
          </button>

          {/* Divider "or" */}
          <div className="w-full flex items-center my-3.5 text-xs text-[var(--text-muted)] font-mono">
            <div className="flex-1 border-t border-[var(--border)]/40" />
            <span className="px-3 opacity-60">or</span>
            <div className="flex-1 border-t border-[var(--border)]/40" />
          </div>

          {/* Action 2: Dial / Send Button */}
          <a
            href={`tel:${cashNumber}`}
            className="w-full py-2.5 px-6 rounded-full bg-[#E10600] hover:bg-[#c70500] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-md active:scale-98"
          >
            <Smartphone size={15} />
            <span>Send via Etisalat Cash</span>
          </a>
        </div>
      </div>

      {/* Bottom Appreciation Banner (Clean, no border) */}
      <div className="w-full text-center pt-4 flex flex-col items-center">
        <p className="text-xs text-[var(--text-muted)]">
          Thank you for your support!
        </p>
      </div>
    </div>
  );
};

export default SupportCards;
