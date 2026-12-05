"use client";

import { AppVersion } from "@/components/AppVersion";
import React, { useContext, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DownloadSimple } from "@phosphor-icons/react/dist/csr/DownloadSimple";
import { Trash } from "@phosphor-icons/react/dist/csr/Trash";
import { UploadSimple } from "@phosphor-icons/react/dist/csr/UploadSimple";
import { MovieContext } from "@/app/context/MovieContext";
import { StatusModal } from "@/components/StatusModal";
import { PageHeader } from "@/components/PageHeader";
import { SegmentedControl } from "@/components/SegmentedControl";
import { Button } from "@/components/ui/button";
import { showToast } from "@/utils/showToast";
import { exportUtils } from "@/utils/export";
import { importUtils, selectNewImportedItems } from "@/utils/import";
import styles from "./style.module.css";

type ExportFormat = "json" | "csv";
type ExportFilter = "all" | "movies" | "series";

export default function SettingsPage() {
  const context = useContext(MovieContext);
  if (!context) throw new Error("MovieContext not found");

  const router = useRouter();
  const { state, dispatch } = context;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [exportFormat, setExportFormat] = useState<ExportFormat>("json");
  const [exportScope, setExportScope] = useState<ExportFilter>("all");
  const [dragging, setDragging] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [modal, setModal] = useState<{
    open: boolean;
    variant: "success" | "error";
    title: string;
    description: string;
    actionLabel: string;
  }>({
    open: false,
    variant: "success",
    title: "",
    description: "",
    actionLabel: "",
  });

  const openModal = (next: Omit<typeof modal, "open">) => {
    setModal({ ...next, open: true });
  };

  const closeModal = () => {
    setModal((prev) => ({ ...prev, open: false }));
  };

  const handleExport = (format: ExportFormat, filter: ExportFilter) => {
    if (state.items.length === 0) {
      openModal({
        variant: "error",
        title: "Nothing to export",
        description: "Your library is empty. Add items before exporting.",
        actionLabel: "Go to My List",
      });
      return;
    }
    if (filter !== "all" && !state.items.some((i) => (filter === "movies" ? i.type === "movie" : i.type === "tv"))) {
      openModal({
        variant: "error",
        title: "Nothing to export",
        description: `You don't have any ${filter === "movies" ? "films" : "series"} saved yet.`,
        actionLabel: "Go to My List",
      });
      return;
    }

    if (format === "json") {
      exportUtils.toJSON(state.items, filter);
    } else {
      exportUtils.toCSV(state.items, filter);
    }

    openModal({
      variant: "success",
      title: "Export started",
      description: "Your download should start automatically.",
      actionLabel: "Go to My List",
    });
  };

  const handleImport = async (file: File) => {
    try {
      const imported = await importUtils.fromJSON(file);

      const { newItems, skipped } = selectNewImportedItems(state.items, imported);

      // Add all new items
      newItems.forEach((item) => {
        dispatch({ type: "ADD_ITEM", payload: item });
      });

      openModal({
        variant: "success",
        title: "Import complete",
        description: `Imported ${newItems.length} new items. ${skipped} duplicates skipped.`,
        actionLabel: "Go to My List",
      });
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to import";
      openModal({
        variant: "error",
        title: "Import failed",
        description: `${msg}. Choose a JSON backup exported from Media Tracker.`,
        actionLabel: "Try Again",
      });
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleImport(file);
    }
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) handleImport(file);
  };

  const itemCount = state.items.length;
  const stats = [
    { label: "Titles", value: itemCount },
    { label: "Watched", value: state.items.filter((i) => i.status === "watched").length },
    { label: "Watchlist", value: state.items.filter((i) => i.status === "watchlist").length },
    { label: "Films", value: state.items.filter((i) => i.type === "movie").length },
    { label: "Series", value: state.items.filter((i) => i.type === "tv").length },
    { label: "Rated", value: state.items.filter((i) => i.rating !== null).length },
  ];

  return (
    <div className={styles.page}>
      <PageHeader title="Settings" description="Your library is stored in this browser. Back it up, move it to another device, or start over." />

      <section className={styles.section} aria-labelledby="stats-title">
        <h2 id="stats-title" className={styles.sectionTitle}>
          Library
        </h2>
        <dl className={styles.stats}>
          {stats.map((stat) => (
            <div key={stat.label} className={styles.stat}>
              <dt>{stat.label}</dt>
              <dd>{stat.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={styles.section} aria-labelledby="export-title">
        <div className={styles.sectionHead}>
          <h2 id="export-title" className={styles.sectionTitle}>
            Export
          </h2>
          <p className={styles.sectionText}>JSON keeps everything and can be imported again. CSV opens in spreadsheets.</p>
        </div>
        <div className={styles.exportRow}>
          <SegmentedControl
            ariaLabel="Export format"
            value={exportFormat}
            onChange={setExportFormat}
            options={[
              { value: "json", label: "JSON backup" },
              { value: "csv", label: "CSV" },
            ]}
          />
          <SegmentedControl
            ariaLabel="What to export"
            value={exportScope}
            onChange={setExportScope}
            options={[
              { value: "all", label: "Everything" },
              { value: "movies", label: "Films" },
              { value: "series", label: "Series" },
            ]}
          />
          <Button onClick={() => handleExport(exportFormat, exportScope)}>
            <DownloadSimple weight="bold" aria-hidden="true" />
            Download
          </Button>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="import-title">
        <div className={styles.sectionHead}>
          <h2 id="import-title" className={styles.sectionTitle}>
            Import
          </h2>
          <p className={styles.sectionText}>
            Adds titles from a Media Tracker JSON backup. Titles already in your list are skipped; nothing is removed.
          </p>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileSelect}
          className="visually-hidden"
          id="file-input"
        />
        <label
          htmlFor="file-input"
          className={`${styles.dropzone} ${dragging ? styles.dragging : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <UploadSimple className={styles.dropIcon} aria-hidden="true" />
          <span className={styles.dropTitle}>{dragging ? "Drop to import" : "Choose a backup file"}</span>
          <span className={styles.dropHint}>or drag a .json file here</span>
        </label>
      </section>

      <section className={`${styles.section} ${styles.danger}`} aria-labelledby="danger-title">
        <div className={styles.sectionHead}>
          <h2 id="danger-title" className={styles.sectionTitle}>
            Clear library
          </h2>
          <p className={styles.sectionText}>Removes every title, rating and date from this browser. Export a backup first.</p>
        </div>
        <Button variant="secondary" className={styles.dangerButton} onClick={() => setConfirmClear(true)} disabled={itemCount === 0}>
          <Trash weight="bold" aria-hidden="true" />
          Clear all data
        </Button>
      </section>

      <AppVersion inline />

      <StatusModal
        open={confirmClear}
        variant="confirm"
        title={`Clear ${itemCount} ${itemCount === 1 ? "title" : "titles"}?`}
        description="This removes your whole library from this browser and can't be undone."
        actionLabel="Clear library"
        closeLabel="Cancel"
        onAction={() => {
          dispatch({ type: "SET_ITEMS", payload: [] });
          setConfirmClear(false);
          showToast("Library cleared");
        }}
        onClose={() => setConfirmClear(false)}
      />

      <StatusModal
        open={modal.open}
        variant={modal.variant}
        title={modal.title}
        description={modal.description}
        actionLabel={modal.actionLabel}
        onAction={() => {
          if (modal.actionLabel === "Try Again") {
            closeModal();
            fileInputRef.current?.click();
            return;
          }
          closeModal();
          router.push("/list");
        }}
        onClose={closeModal}
      />
    </div>
  );
}
