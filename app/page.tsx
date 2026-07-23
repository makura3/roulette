'use client'

import { useRef, useState } from "react";
import { motion, useAnimation } from "framer-motion";
import confetti from "canvas-confetti";

type Item = {
    label: string;
    from: string;
    to: string;
    glow: string;
    probability: number;
};

const ITEMS: Item[] = [
    { label: "SR", from: "#f9d976", to: "#f39c12", glow: "#ffd54f", probability: 0.001 },
    { label: "S", from: "#ff6b6b", to: "#c0392b", glow: "#ff6b6b", probability: 0.009 },
    { label: "A", from: "#4facfe", to: "#2563eb", glow: "#60a5fa", probability: 0.02 },
    { label: "B", from: "#43e97b", to: "#16a34a", glow: "#6ee7a0", probability: 0.97 },
];

function pickWeightedIndex(items: Item[]): number {
    const total = items.reduce((sum, item) => sum + item.probability, 0);
    const roll = Math.random() * total;
    let cumulative = 0;
    for (let i = 0; i < items.length; i++) {
        cumulative += items[i].probability;
        if (roll < cumulative) return i;
    }
    return items.length - 1;
}

const SPIN_DURATION_SEC = 10;
const SLICE_ANGLE = 360 / ITEMS.length;
const A_INDEX = ITEMS.findIndex((item) => item.label === "A");
const S_INDEX = ITEMS.findIndex((item) => item.label === "S");
const RANDOM_POOL = ITEMS.filter((item) => item.label !== "A" && item.label !== "S");

// Aは平均3回に1回、Sは平均10回に1回の間隔でカウントダウンし、0になったら確定当選
const A_INTERVAL: [number, number] = [2, 4];
const S_INTERVAL: [number, number] = [8, 12];
// Aが当選したらSを1回、Sが当選したらAを1回禁止(連続当選防止)
const A_BLOCKS_S_FOR = 1;
const S_BLOCKS_A_FOR = 1;

const randInt = ([min, max]: [number, number]) =>
    min + Math.floor(Math.random() * (max - min + 1));

export default function RoulettePage() {
    const controls = useAnimation();
    const [spinning, setSpinning] = useState(false);
    const [result, setResult] = useState<Item | null>(null);
    const rotationRef = useRef(0);
    const countdownARef = useRef(randInt([0, A_INTERVAL[1] - 1]));
    const countdownSRef = useRef(randInt([0, S_INTERVAL[1] - 1]));
    const suppressARef = useRef(0);
    const suppressSRef = useRef(0);

    const fireConfetti = (color: string) => {
        confetti({
            particleCount: 120,
            spread: 80,
            origin: { y: 0.5 },
            colors: [color, "FFFFFF_1FFFFFF_1", "FFD54F_1FFD54F_1"],
        });
    };

    const handleSpin = async () => {
        if (spinning) return;

        setResult(null);
        setSpinning(true);

        const dueA = countdownARef.current <= 0;
        const dueS = countdownSRef.current <= 0;
        const blockedA = suppressARef.current > 0;
        const blockedS = suppressSRef.current > 0;

        let winnerIndex: number;
        if (dueA && !blockedA) {
            winnerIndex = A_INDEX;
        } else if (dueS && !blockedS) {
            winnerIndex = S_INDEX;
        } else {
            winnerIndex = ITEMS.indexOf(RANDOM_POOL[pickWeightedIndex(RANDOM_POOL)]);
        }

        if (winnerIndex === A_INDEX) {
            countdownARef.current = randInt(A_INTERVAL);
        } else if (!dueA) {
            countdownARef.current -= 1;
        }

        if (winnerIndex === S_INDEX) {
            countdownSRef.current = randInt(S_INTERVAL);
        } else if (!dueS) {
            countdownSRef.current -= 1;
        }

        if (winnerIndex === A_INDEX) {
            suppressSRef.current = A_BLOCKS_S_FOR;
        } else if (suppressSRef.current > 0) {
            suppressSRef.current -= 1;
        }

        if (winnerIndex === S_INDEX) {
            suppressARef.current = S_BLOCKS_A_FOR;
        } else if (suppressARef.current > 0) {
            suppressARef.current -= 1;
        }

        const targetAngleInWheel = winnerIndex * SLICE_ANGLE + SLICE_ANGLE / 2;
        const spinCount = 6 + Math.floor(Math.random() * 5); // 6〜10周でばらつかせる
        const fullSpins = 360 * spinCount;
        const randomOffset = Math.random() * (SLICE_ANGLE * 0.6) - SLICE_ANGLE * 0.3;

        const current = rotationRef.current;
        const newRotation =
            current +
            fullSpins +
            (360 - (current % 360)) -
            targetAngleInWheel +
            randomOffset;

        rotationRef.current = newRotation;

        await controls.start({
            rotate: newRotation,
            transition: {
                duration: SPIN_DURATION_SEC,
                ease: [0.12, 0.85, 0.2, 1],
            },
        });

        const winner = ITEMS[winnerIndex];
        setSpinning(false);
        setResult(winner);
        fireConfetti(winner.glow);
    };

    return (
        <div className="relative flex min-h-screen flex-col items-center justify-center gap-8 overflow-hidden bg-[radial-gradient(ellipse_at_top,_#241b3d_0%,_#0f0a1e_60%)] px-4 py-12 text-white">
            {/* 背景の装飾グロー */}
            <div className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-fuchsia-500/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-32 right-1/4 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl" />

            <div className="relative z-10 flex h-[320px] w-[320px] items-center justify-center">
                {/* ポインター */}
                <div className="absolute -top-3 left-1/2 z-20 -translate-x-1/2">
                    <div
                        className="h-0 w-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
                        style={{
                            borderLeft: "18px solid transparent",
                            borderRight: "18px solid transparent",
                            borderTop: "28px solid white",
                        }}
                    />
                </div>

                {/* 外周グロー枠 */}
                <div className="targetAngleInWheel  inset-0 rounded-full bg-gradient-to-br from-white/40 via-white/10 to-transparent p-[6px] shadow-[0_0_40px_rgba(168,85,247,0.45)]">
                    <div className="h-full w-full rounded-full bg-black/20" />
                </div>

                <motion.div
                    animate={controls}
                    initial={{ rotate: 0 }}
                    className="absolute inset-[10px] overflow-hidden rounded-full border-4 border-white/80 shadow-inner"
                    style={{
                        background: `conic-gradient(from 0deg, ${ITEMS.map((item, i) => {
                            const start = i * SLICE_ANGLE;
                            const end = start + SLICE_ANGLE;
                            return `${item.from} ${start}deg, ${item.to} ${end}deg`;
                        }).join(", ")})`,
                    }}
                >
                    {ITEMS.map((item, i) => {
                        const midAngle = i * SLICE_ANGLE + SLICE_ANGLE / 2;
                        return (
                            <span
                                key={item.label}
                                className="absolute left-1/2 top-1/2 text-2xl font-black text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]"
                                style={{
                                    transform: `rotate(${midAngle}deg) translate(0, -95px) rotate(${-midAngle}deg) translate(-50%, -50%)`,
                                }}
                            >
                                {item.label}
                            </span>
                        );
                    })}
                </motion.div>

                {/* 中央ハブ */}
                <div className="absolute z-10 h-14 w-14 rounded-full border-4 border-white/90 bg-gradient-to-br from-purple-400 to-pink-500 shadow-[0_0_20px_rgba(236,72,153,0.7)]" />
            </div>

            <motion.button
                onClick={handleSpin}
                disabled={spinning}
                whileHover={!spinning ? { scale: 1.05 } : undefined}
                whileTap={!spinning ? { scale: 0.95 } : undefined}
                className={`z-10 rounded-full px-10 py-3 text-lg font-bold tracking-wide shadow-lg transition-colors ${spinning
                    ? "cursor-not-allowed bg-white/20 text-white/60"
                    : "bg-white text-black shadow-white/40 hover:brightness-95"
                    }`}
            >
                {spinning ? "回転中..." : "スタート！"}
            </motion.button>

            <div className="z-10 h-10">
                {result && (
                    <motion.p
                        key={result.label}
                        initial={{ opacity: 0, scale: 0.6, y: -10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{ type: "spring", stiffness: 300, damping: 15 }}
                        className="text-3xl font-black"
                        style={{ color: result.glow, textShadow: `0 0 20px ${result.glow}` }}
                    >
                        結果: {result.label} !!
                    </motion.p>
                )}
            </div>
        </div>
    );
}