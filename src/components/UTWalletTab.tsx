import { useEffect, useState } from 'react';
import { Check, Coins, Gift, Sparkles, Wallet } from 'lucide-react';
import { UTState } from '../game/types';
import { WALLET_MILESTONES, WALLET_OFFERS } from '../game/ut';

interface UTWalletTabProps {
  ut: UTState;
  onDeposit: (amountBRL: number, coins: number, bonusPackId: string, label: string, prizeLabel: string) => void;
  onClaimMilestone: (milestoneId: string, coins: number, packId: string, label: string) => void;
  onOpenFreeChest: () => void;
}

const FREE_CHEST_COOLDOWN_MS = 120_000; // 2 minutos

function fmtCoins(n: number): string {
  return n.toLocaleString('pt-BR');
}

export function UTWalletTab({
  ut,
  onDeposit,
  onClaimMilestone,
  onOpenFreeChest,
}: UTWalletTabProps) {
  const [customBRL, setCustomBRL] = useState('30');
  const [now, setNow] = useState(() => Date.now());
  const invested = ut.investedBRL ?? 0;
  const claimed = ut.claimedMilestones ?? [];
  const history = ut.walletHistory ?? [];

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const remainingMs = Math.max(0, (ut.lastFreeChestAt ?? 0) + FREE_CHEST_COOLDOWN_MS - now);
  const chestReady = remainingMs === 0;
  const remSec = Math.ceil(remainingMs / 1000);
  const remLabel = `${Math.floor(remSec / 60)}:${String(remSec % 60).padStart(2, '0')}`;

  const parsedCustom = Math.max(5, Math.min(1000, Math.round(Number(customBRL) || 0)));
  const customCoins = parsedCustom * 2000;
  const customPack =
    parsedCustom >= 200
      ? { id: 'pack_icone', label: 'Pacote Lendas & TOTY grátis' }
      : parsedCustom >= 100
      ? { id: 'pack_walkout', label: 'Pacote Walkout 85+ grátis' }
      : parsedCustom >= 50
      ? { id: 'pack_ouro', label: 'Pacote Ouro grátis' }
      : parsedCustom >= 20
      ? { id: 'pack_prata', label: 'Pacote Prata grátis' }
      : { id: 'pack_bronze', label: 'Pacote Bronze grátis' };

  return (
    <div className="mt-6 space-y-6">
      {/* Top Banner */}
      <div className="bg-[#121820] border border-[#C8FF00]/35 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#C8FF00] flex items-center gap-1.5">
            <Wallet size={14} /> Carteira Virtual · Recarga simulada no jogo
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white mt-0.5 leading-none">
            Coloque dinheiro e ganhe prêmios
          </h2>
          <p className="text-xs text-[#A6B0BE] mt-1.5">
            Simulação gratuita dentro do jogo (sem cobrança real). Cada valor adicionado entrega
            moedas + um pacote de prêmio aberto na hora e libera a trilha VIP.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 shrink-0">
          <div className="flex items-center gap-6 font-mono-num bg-[#0B0E11] border border-white/10 px-5 py-3">
            <div>
              <div className="text-[10px] text-[#94A0B0]">Total adicionado</div>
              <div className="text-2xl font-bold text-white">R$ {fmtCoins(invested)}</div>
            </div>
            <div className="h-8 w-px bg-white/10" />
            <div>
              <div className="text-[10px] text-[#94A0B0]">Saldo moedas</div>
              <div className="text-2xl font-bold text-[#C8FF00]">{fmtCoins(ut.coins)}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Free Bonus Prize Chest */}
      <div className="bg-[#141D11] border border-[#C8FF00]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 bg-[#C8FF00]/15 border border-[#C8FF00]/40 flex items-center justify-center text-[#C8FF00] shrink-0">
            <Gift size={22} />
          </div>
          <div>
            <div className="font-display text-2xl font-extrabold text-white leading-none">
              Baú de Prêmio Grátis
            </div>
            <div className="text-xs text-[#CBD5E1] mt-1">
              Sorteia moedas extras ou pacotes Bronze, Prata, Ouro e até Walkout 85+ grátis.
            </div>
          </div>
        </div>
        <button
          type="button"
          disabled={!chestReady}
          onClick={onOpenFreeChest}
          className={`px-6 py-2.5 font-display text-lg font-extrabold tracking-wide whitespace-nowrap shrink-0 transition-colors ${
            chestReady
              ? 'fc-slant bg-[#C8FF00] text-[#0B0E11] hover:bg-[#D8FF45]'
              : 'bg-[#1A212B] text-[#94A0B0] font-mono-num text-sm cursor-not-allowed'
          }`}
        >
          {chestReady ? 'Abrir baú grátis' : `Próximo em ${remLabel}`}
        </button>
      </div>

      {/* Preset Offers */}
      <div>
        <div className="text-xs font-semibold text-[#9BA6B5] mb-3">
          Opções rápidas com prêmio imediato
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {WALLET_OFFERS.map((offer) => (
            <div
              key={offer.id}
              className="bg-[#121820] border border-white/12 p-4 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="h-1 w-full mb-3" style={{ backgroundColor: offer.accent }} />
                <div className="text-[11px] text-[#9BA6B5] font-medium">{offer.label}</div>
                <div className="font-display text-4xl font-extrabold text-white mt-0.5 leading-none font-mono-num">
                  R$ {offer.amountBRL}
                </div>
                <div className="mt-3 flex items-center gap-1.5 font-mono-num text-sm font-bold text-[#C8FF00]">
                  <Coins size={15} /> +{fmtCoins(offer.coins)}
                </div>
                <div className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-[#E2E8F0]">
                  <Gift size={14} className="shrink-0 mt-0.5" style={{ color: offer.accent }} />
                  <span>{offer.bonusPackLabel}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onDeposit(
                    offer.amountBRL,
                    offer.coins,
                    offer.bonusPackId,
                    offer.label,
                    offer.bonusPackLabel
                  )
                }
                className="w-full py-2.5 bg-[#C8FF00] text-[#0B0E11] font-display text-base font-extrabold tracking-wide hover:bg-[#D8FF45] transition-colors"
              >
                Adicionar R$ {offer.amountBRL}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Custom Deposit + VIP Prize Milestones */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Custom amount */}
        <div className="lg:col-span-5 bg-[#121820] border border-white/10 p-5">
          <div className="text-xs font-semibold text-[#C8FF00]">Valor personalizado</div>
          <h3 className="font-display text-2xl font-extrabold text-white mt-0.5">
            Escolher quanto colocar
          </h3>
          <p className="text-xs text-[#94A0B0] mt-1">
            Digite qualquer valor entre R$ 5 e R$ 1.000 (simulado). Quanto maior o valor, melhor o
            pacote prêmio ganho!
          </p>

          <div className="mt-4 flex items-center gap-2">
            <span className="px-3 py-2.5 bg-[#0B0E11] border border-white/15 font-mono-num font-bold text-[#94A0B0]">
              R$
            </span>
            <input
              type="number"
              min={5}
              max={1000}
              value={customBRL}
              onChange={(e) => setCustomBRL(e.target.value)}
              className="flex-1 bg-[#0B0E11] border border-white/15 px-3 py-2.5 font-mono-num text-lg font-bold text-white focus:border-[#C8FF00] focus:outline-none"
            />
          </div>

          <div className="mt-4 bg-[#0B0E11] border border-white/10 p-3.5 space-y-1.5 text-xs font-mono-num">
            <div className="flex justify-between">
              <span className="text-[#94A0B0]">Moedas recebidas</span>
              <span className="text-[#C8FF00] font-bold">+{fmtCoins(customCoins)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#94A0B0]">Prêmio bônus</span>
              <span className="text-white font-semibold">{customPack.label}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onDeposit(
                parsedCustom,
                customCoins,
                customPack.id,
                `Depósito livre R$ ${parsedCustom}`,
                customPack.label
              )
            }
            className="mt-4 w-full fc-slant py-3 bg-[#C8FF00] text-[#0B0E11] font-display text-xl font-extrabold hover:bg-[#D8FF45] inline-flex items-center justify-center gap-2"
          >
            <Sparkles size={17} /> Confirmar e ganhar prêmio
          </button>
        </div>

        {/* VIP Milestones */}
        <div className="lg:col-span-7 bg-[#121820] border border-white/10 p-5">
          <div className="text-xs font-semibold text-[#C8FF00]">Trilha VIP</div>
          <h3 className="font-display text-2xl font-extrabold text-white mt-0.5 mb-4">
            Prêmios acumulados
          </h3>

          <div className="space-y-3">
            {WALLET_MILESTONES.map((m) => {
              const unlocked = invested >= m.targetBRL;
              const isClaimed = claimed.includes(m.id);
              const pct = Math.min(100, Math.round((invested / m.targetBRL) * 100));
              return (
                <div
                  key={m.id}
                  className="bg-[#0B0E11] border border-white/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-lg font-bold text-white">{m.title}</span>
                      <span className="font-mono-num text-[11px] text-[#9BA6B5]">
                        R$ {Math.min(invested, m.targetBRL)} / R$ {m.targetBRL}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 bg-[#1B222C] overflow-hidden">
                      <div
                        className="h-full bg-[#C8FF00] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="mt-1.5 text-xs text-[#C8FF00] font-medium">{m.rewardLabel}</div>
                  </div>

                  {isClaimed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#64748B] shrink-0">
                      <Check size={14} /> Resgatado
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onClaimMilestone(m.id, m.rewardCoins, m.rewardPackId, m.title)}
                      className={`px-4 py-2 text-xs font-display text-sm font-extrabold shrink-0 ${
                        unlocked
                          ? 'bg-[#C8FF00] text-[#0B0E11] hover:bg-[#D8FF45]'
                          : 'bg-[#1A212B] text-[#64748B] cursor-not-allowed'
                      }`}
                    >
                      Resgatar prêmio
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Transaction History */}
      {history.length > 0 && (
        <div className="bg-[#121820] border border-white/10 p-5">
          <div className="text-xs font-semibold text-[#9BA6B5] mb-3">Histórico de recargas e prêmios</div>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {history.slice(0, 12).map((tx) => (
              <div
                key={tx.id}
                className="flex flex-wrap items-center justify-between gap-2 text-xs border-b border-white/5 pb-2 last:border-b-0 font-mono-num"
              >
                <span className="text-[#94A0B0]">{tx.date}</span>
                <span className="text-white font-semibold">{tx.label}</span>
                <span className="text-[#CBD5E1]">R$ {tx.amountBRL}</span>
                <span className="text-[#C8FF00] font-bold">+{fmtCoins(tx.coinsAdded)}</span>
                <span className="text-[#FACC15]">{tx.prizeLabel}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
