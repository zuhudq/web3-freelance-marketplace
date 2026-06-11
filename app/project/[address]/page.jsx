"use client";

export const dynamic = "force-static";
import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { ethers } from "ethers";
import { escrowABI } from "../../../src/utils/constants";
import { supabase } from "../../../src/utils/supabase";
import toast, { Toaster } from "react-hot-toast";

export default function ProjectRoom() {
  const params = useParams();
  const router = useRouter();
  const contractAddress = params.address;

  const [account, setAccount] = useState("");
  const [contractData, setContractData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);

  const [jobId, setJobId] = useState(null);
  const [workLinkInput, setWorkLinkInput] = useState("");
  const [savedWorkLink, setSavedWorkLink] = useState("");
  const [revisionNote, setRevisionNote] = useState("");

  const [isRevisionModalOpen, setIsRevisionModalOpen] = useState(false);
  const [revisionInput, setRevisionInput] = useState("");

  const loadContractData = useCallback(async () => {
    try {
      if (!window.ethereum) return;
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const address = await signer.getAddress();
      setAccount(address);

      const escrowContract = new ethers.Contract(
        contractAddress,
        escrowABI,
        signer,
      );

      const client = await escrowContract.client();
      const freelancer = await escrowContract.freelancer();
      const totalBudgetRaw = await escrowContract.totalBudget();
      const totalMilestones = await escrowContract.totalMilestones();
      const currentMilestone = await escrowContract.currentMilestone();
      const status = await escrowContract.status();
      const balance = await escrowContract.getContractBalance();

      const { data: jobData } = await supabase
        .from("jobs")
        .select("id, budget_eth, work_link, revision_note")
        .eq("escrow_contract_address", contractAddress)
        .single();

      if (jobData) {
        setJobId(jobData.id);
        setSavedWorkLink(jobData.work_link);
        setRevisionNote(jobData.revision_note);
      }

      const finalBudget =
        parseFloat(ethers.formatEther(totalBudgetRaw)) > 0
          ? ethers.formatEther(totalBudgetRaw)
          : jobData
            ? jobData.budget_eth.toString()
            : "0";

      setContractData({
        client,
        freelancer,
        totalBudget: finalBudget,
        totalMilestones: Number(totalMilestones),
        currentMilestone: Number(currentMilestone),
        status: Number(status),
        balance: ethers.formatEther(balance),
      });
      setIsLoading(false);
    } catch (error) {
      console.error("Gagal memuat data:", error);
      setIsLoading(false);
    }
  }, [contractAddress]);

  // 1. FIXED: Dibungkus fungsi asinkron internal agar linter tenang
  useEffect(() => {
    const fetchData = async () => {
      await loadContractData();
    };
    fetchData();
  }, [loadContractData]);

  // Aksi 1: Deposit
  const handleDeposit = async () => {
    try {
      setIsProcessing(true);
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const escrowContract = new ethers.Contract(
        contractAddress,
        escrowABI,
        signer,
      );

      const exactBudget = contractData.totalBudget;
      const toastId = toast.loading(
        `Menunggu konfirmasi MetaMask untuk ${exactBudget} ETH...`,
      );

      const tx = await escrowContract.depositFunds({
        value: ethers.parseEther(exactBudget.toString()),
      });
      await tx.wait();

      toast.success("Dana berhasil dikunci secara On-Chain!", { id: toastId });
      loadContractData();
    } catch (error) {
      // 2. FIXED: Cetak error ke konsol agar tidak ditandai "unused-vars"
      console.error(error);
      toast.error("Transaksi deposit dibatalkan atau gagal.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Aksi 2: Submit Pekerjaan
  const handleSubmitWork = async () => {
    if (!workLinkInput.trim())
      return toast.error("Link Bukti Pekerjaan wajib diisi!");

    try {
      setIsProcessing(true);
      const toastId = toast.loading("Mengirim pekerjaan ke klien...");

      const { error } = await supabase
        .from("jobs")
        .update({ work_link: workLinkInput, revision_note: null })
        .eq("id", jobId);
      if (error) throw error;

      if (contractData.status === 1) {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const escrowContract = new ethers.Contract(
          contractAddress,
          escrowABI,
          signer,
        );
        const tx = await escrowContract.submitMilestoneWork();
        await tx.wait();
      }

      toast.success("Pekerjaan berhasil dikirim untuk direview!", {
        id: toastId,
      });
      setWorkLinkInput("");
      loadContractData();
    } catch (error) {
      console.error(error);
      toast.error("Gagal mengirim pekerjaan.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Aksi Klien: Eksekusi Revisi
  const executeRevision = async () => {
    if (!revisionInput.trim())
      return toast.error("Catatan revisi tidak boleh kosong!");

    try {
      setIsProcessing(true);
      const toastId = toast.loading("Mengirim permintaan revisi...");

      const { error } = await supabase
        .from("jobs")
        .update({ work_link: null, revision_note: revisionInput })
        .eq("id", jobId);

      if (error) throw error;
      toast.success("Permintaan revisi berhasil dikirim!", { id: toastId });
      setIsRevisionModalOpen(false);
      setRevisionInput("");
      loadContractData();
    } catch (error) {
      console.error(error);
      toast.error("Gagal meminta revisi.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Aksi 3: Cairkan Dana
  const handleReleaseFunds = async () => {
    try {
      setIsProcessing(true);
      const toastId = toast.loading(
        "Memproses pencairan dana via Smart Contract...",
      );

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const escrowContract = new ethers.Contract(
        contractAddress,
        escrowABI,
        signer,
      );

      const tx = await escrowContract.releaseMilestoneFunds();
      await tx.wait();

      const latestStatus = await escrowContract.status();

      if (Number(latestStatus) === 4) {
        await supabase
          .from("jobs")
          .update({ status: "completed" })
          .eq("id", jobId);
      } else {
        await supabase
          .from("jobs")
          .update({ work_link: null, revision_note: null })
          .eq("id", jobId);
      }

      toast.success("Dana berhasil dicairkan ke Freelancer! 🎉", {
        id: toastId,
      });
      loadContractData();
    } catch (error) {
      console.error(error);
      toast.error("Gagal mencairkan dana. Transaksi ditolak.");
    } finally {
      setIsProcessing(false);
    }
  };

  const statusLabel = [
    "Menunggu Deposit Klien",
    "Proyek Berjalan",
    "Menunggu Persetujuan",
    "Dalam Sengketa",
    "Proyek Selesai",
  ];

  if (isLoading)
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#0A0F1E",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#00E5A0",
        }}
      >
        Memuat Ruang Kerja...
      </div>
    );
  if (!contractData)
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#0A0F1E",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#EF4444",
        }}
      >
        Gagal menemukan kontrak ini.
      </div>
    );

  const isClient = account.toLowerCase() === contractData.client.toLowerCase();
  const isFreelancer =
    account.toLowerCase() === contractData.freelancer.toLowerCase();

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#0A0F1E",
        color: "#F0F4FF",
        fontFamily: "sans-serif",
        padding: "40px",
        position: "relative",
      }}
    >
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: "#0D1526",
            color: "#F0F4FF",
            border: "1px solid rgba(255,255,255,0.13)",
            borderRadius: "12px",
            fontSize: "14px",
          },
          success: { iconTheme: { primary: "#00E5A0", secondary: "#0A0F1E" } },
          error: { iconTheme: { primary: "#EF4444", secondary: "#0A0F1E" } },
        }}
      />

      {isRevisionModalOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(10,15,30,0.8)",
            backdropFilter: "blur(8px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 999,
            animation: "fadeIn 0.2s ease",
          }}
        >
          <div
            style={{
              background: "#0D1526",
              border: "1px solid rgba(239,68,68,0.3)",
              borderRadius: 20,
              padding: 32,
              width: "100%",
              maxWidth: 480,
              boxShadow: "0 24px 48px rgba(0,0,0,0.5)",
            }}
          >
            <h3
              style={{
                fontSize: 20,
                fontWeight: 700,
                color: "#FFF",
                marginBottom: 8,
              }}
            >
              Permintaan Revisi
            </h3>
            <p style={{ fontSize: 13, color: "#8B9DC0", marginBottom: 24 }}>
              Jelaskan secara detail bagian mana yang perlu diperbaiki oleh
              Freelancer.
            </p>

            <textarea
              placeholder="Contoh: Tolong perbaiki warna tombol di bagian header..."
              value={revisionInput}
              onChange={(e) => setRevisionInput(e.target.value)}
              style={{
                width: "100%",
                height: 120,
                background: "rgba(0,0,0,0.3)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 8,
                padding: 16,
                color: "#FFF",
                resize: "none",
                outline: "none",
                marginBottom: 24,
                fontSize: 14,
              }}
              autoFocus
            />

            <div
              style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}
            >
              <button
                onClick={() => setIsRevisionModalOpen(false)}
                style={{
                  padding: "10px 20px",
                  background: "transparent",
                  color: "#8B9DC0",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 8,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Batal
              </button>
              <button
                onClick={executeRevision}
                disabled={isProcessing}
                style={{
                  padding: "10px 24px",
                  background: "#EF4444",
                  color: "#FFF",
                  border: "none",
                  borderRadius: 8,
                  fontWeight: 700,
                  cursor: isProcessing ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                {isProcessing ? "Mengirim..." : "Kirim Revisi ✕"}
              </button>
            </div>
          </div>
        </div>
      )}

      <button
        onClick={() => router.push("/")}
        style={{
          background: "transparent",
          border: "none",
          color: "#8B9DC0",
          cursor: "pointer",
          marginBottom: 32,
          fontSize: 14,
        }}
      >
        ← Kembali ke Dashboard
      </button>

      <div style={{ maxWidth: 860, margin: "0 auto" }}>
        <header style={{ marginBottom: 40 }}>
          <h1 style={{ fontSize: 32, fontWeight: 700, marginBottom: 8 }}>
            Project Workspace
          </h1>
          <p
            style={{
              fontSize: 13,
              fontFamily: "monospace",
              color: "#00E5A0",
              background: "rgba(0,229,160,0.1)",
              padding: "4px 12px",
              borderRadius: 6,
              display: "inline-block",
              border: "1px solid rgba(0,229,160,0.2)",
            }}
          >
            Contract: {contractAddress}
          </p>
        </header>

        <div
          style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32 }}
        >
          {/* Panel Kiri */}
          <div
            style={{
              background: "#0D1526",
              padding: 24,
              borderRadius: 16,
              border: "1px solid rgba(255,255,255,0.05)",
            }}
          >
            <h2
              style={{
                fontSize: 18,
                fontWeight: 600,
                marginBottom: 24,
                borderBottom: "1px solid rgba(255,255,255,0.05)",
                paddingBottom: 16,
              }}
            >
              Detail Escrow
            </h2>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 16,
                fontSize: 14,
              }}
            >
              <div>
                <p style={{ color: "#8B9DC0", marginBottom: 4 }}>
                  Status Terkini
                </p>
                <p
                  style={{
                    fontWeight: 600,
                    color: contractData.status === 4 ? "#00E5A0" : "#FFF",
                  }}
                >
                  {statusLabel[contractData.status]}
                </p>
              </div>
              <div>
                <p style={{ color: "#8B9DC0", marginBottom: 4 }}>
                  Total Anggaran (Terkunci)
                </p>
                <p style={{ fontWeight: 700, color: "#00E5A0", fontSize: 20 }}>
                  {contractData.balance} ETH
                </p>
              </div>

              {savedWorkLink && (
                <div
                  style={{
                    background: "rgba(79,142,247,0.1)",
                    border: "1px solid rgba(79,142,247,0.2)",
                    padding: 16,
                    borderRadius: 8,
                    marginTop: 8,
                  }}
                >
                  <p
                    style={{
                      color: "#4F8EF7",
                      fontSize: 12,
                      fontWeight: 600,
                      marginBottom: 6,
                    }}
                  >
                    🔗 Lampiran Pekerjaan:
                  </p>
                  <a
                    href={savedWorkLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: "#F0F4FF",
                      fontSize: 13,
                      wordBreak: "break-all",
                      textDecoration: "underline",
                    }}
                  >
                    {savedWorkLink}
                  </a>
                </div>
              )}

              {revisionNote && (
                <div
                  style={{
                    background: "rgba(239,68,68,0.1)",
                    border: "1px solid rgba(239,68,68,0.2)",
                    padding: 16,
                    borderRadius: 8,
                    marginTop: 8,
                  }}
                >
                  <p
                    style={{
                      color: "#EF4444",
                      fontSize: 12,
                      fontWeight: 600,
                      marginBottom: 4,
                    }}
                  >
                    ⚠️ Revisi Diminta Klien:
                  </p>
                  <p
                    style={{
                      color: "#F0F4FF",
                      fontSize: 13,
                      fontStyle: "italic",
                    }}
                  >
                    &quot;{revisionNote}&quot;
                  </p>
                </div>
              )}

              <div
                style={{
                  paddingTop: 16,
                  borderTop: "1px solid rgba(255,255,255,0.05)",
                  marginTop: 8,
                }}
              >
                <p style={{ color: "#8B9DC0", marginBottom: 8 }}>Peran Anda:</p>
                {isClient ? (
                  <span
                    style={{
                      background: "rgba(79,142,247,0.2)",
                      color: "#4F8EF7",
                      padding: "4px 10px",
                      borderRadius: 4,
                      fontSize: 12,
                      border: "1px solid rgba(79,142,247,0.3)",
                    }}
                  >
                    Klien Pemberi Kerja
                  </span>
                ) : isFreelancer ? (
                  <span
                    style={{
                      background: "rgba(155,107,247,0.2)",
                      color: "#9B6BF7",
                      padding: "4px 10px",
                      borderRadius: 4,
                      fontSize: 12,
                      border: "1px solid rgba(155,107,247,0.3)",
                    }}
                  >
                    Freelancer
                  </span>
                ) : (
                  <span style={{ color: "#EF4444" }}>
                    Pihak Luar (Read-Only)
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Panel Kanan */}
          <div
            style={{
              background: "#0D1526",
              padding: 24,
              borderRadius: 16,
              border: "1px solid rgba(255,255,255,0.05)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              gap: 16,
            }}
          >
            <h2
              style={{
                fontSize: 16,
                fontWeight: 600,
                marginBottom: 8,
                textAlign: "center",
                color: "#8B9DC0",
              }}
            >
              Panel Kontrol Interaktif
            </h2>

            {isClient && contractData.status === 0 && (
              <button
                onClick={handleDeposit}
                disabled={isProcessing}
                style={{
                  width: "100%",
                  background: "#4F8EF7",
                  color: "#FFF",
                  fontWeight: 700,
                  padding: 16,
                  borderRadius: 12,
                  border: "none",
                  cursor: isProcessing ? "not-allowed" : "pointer",
                }}
              >
                {isProcessing ? "Memproses..." : "1. Kunci Dana (Deposit)"}
              </button>
            )}

            {isFreelancer &&
              (contractData.status === 1 || contractData.status === 2) &&
              !savedWorkLink && (
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 12 }}
                >
                  <input
                    type="url"
                    placeholder="Tempel URL Bukti..."
                    value={workLinkInput}
                    onChange={(e) => setWorkLinkInput(e.target.value)}
                    style={{
                      padding: 14,
                      borderRadius: 8,
                      background: "rgba(0,0,0,0.2)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      color: "#FFF",
                      outline: "none",
                    }}
                  />
                  <button
                    onClick={handleSubmitWork}
                    disabled={isProcessing}
                    style={{
                      width: "100%",
                      background: "#9B6BF7",
                      color: "#FFF",
                      fontWeight: 700,
                      padding: 16,
                      borderRadius: 12,
                      border: "none",
                      cursor: isProcessing ? "not-allowed" : "pointer",
                    }}
                  >
                    {isProcessing
                      ? "Mengirim..."
                      : revisionNote
                        ? "Kirim Ulang Revisi"
                        : "2. Kirim Hasil Pekerjaan"}
                  </button>
                </div>
              )}

            {isClient && contractData.status === 2 && savedWorkLink && (
              <div
                style={{ display: "flex", flexDirection: "column", gap: 12 }}
              >
                <button
                  onClick={handleReleaseFunds}
                  disabled={isProcessing}
                  style={{
                    width: "100%",
                    background: "#00E5A0",
                    color: "#0A0F1E",
                    fontWeight: 700,
                    padding: 16,
                    borderRadius: 12,
                    border: "none",
                    cursor: isProcessing ? "not-allowed" : "pointer",
                  }}
                >
                  {isProcessing ? "Memproses..." : "Setujui & Cairkan Dana ✓"}
                </button>
                <button
                  onClick={() => setIsRevisionModalOpen(true)}
                  disabled={isProcessing}
                  style={{
                    width: "100%",
                    background: "transparent",
                    color: "#EF4444",
                    fontWeight: 600,
                    padding: 14,
                    borderRadius: 12,
                    border: "1px solid rgba(239,68,68,0.3)",
                    cursor: isProcessing ? "not-allowed" : "pointer",
                  }}
                >
                  Tolak & Minta Revisi ✕
                </button>
              </div>
            )}

            {contractData.status === 4 && (
              <div
                style={{
                  textAlign: "center",
                  padding: 20,
                  background: "rgba(0,229,160,0.1)",
                  color: "#00E5A0",
                  borderRadius: 12,
                  border: "1px solid rgba(0,229,160,0.2)",
                  fontWeight: 600,
                }}
              >
                🎉 Transaksi Selesai & Dana Telah Cair!
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
