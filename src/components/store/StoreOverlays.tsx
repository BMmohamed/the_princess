"use client";

import { BagBar } from "./BagBar";
import { DraftBar } from "./DraftBar";
import { CartSheet } from "./CartSheet";
import { FavoritesDrawer } from "./FavoritesDrawer";
import { QuickAddModal } from "./QuickAddModal";
import { SizeGuideModal } from "./SizeGuideModal";

/** Global store overlays, mounted once in the root layout. */
export function StoreOverlays() {
  return (
    <>
      <BagBar />
      <DraftBar />
      <CartSheet />
      <FavoritesDrawer />
      <QuickAddModal />
      <SizeGuideModal />
    </>
  );
}
