import React from "react";
import { SnapCard } from "./SnapCard";
import "./SnapCardRow.css";
import type { SnapInfo } from "@/api/snaps";

/**
 * 스냅 카드 가로 스크롤 Row Props
 * ⚠️ selectedSnapId는 string | null
 */
type SnapCardRowProps = {
    snaps: SnapInfo[];
    selectedSnapId: string | null;
    onSnapSelect: (snapId: string) => void;
};

/**
 * 스냅 카드 가로 스크롤 Row
 */
export const SnapCardRow: React.FC<SnapCardRowProps> = ({
    snaps,
    selectedSnapId,
    onSnapSelect,
}) => {
    if (snaps.length === 0) {
        return (
            <div className="snap-card-row__empty">
                추천 스냅이 없습니다
            </div>
        );
    }

    return (
        <div className="snap-card-row">
            <div className="snap-card-row__scroll-container">
                {snaps.map((snap) => (
                    <SnapCard
                        key={snap.snapId} // ⚠️ string key
                        snap={snap}
                        isSelected={snap.snapId === selectedSnapId} // ⚠️ string 비교
                        onClick={() => onSnapSelect(snap.snapId)} // ⚠️ string 전달
                    />
                ))}
            </div>
        </div>
    );
};
