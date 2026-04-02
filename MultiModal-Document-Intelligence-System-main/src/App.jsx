import React, { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./components/ui/tabs";
import { Card, CardContent } from "./components/ui/card";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { Progress } from "./components/ui/progress";
import {
  Upload,
  Search,
  UploadCloud,
  FileText,
  Eye,
  ShieldCheck,
  Brain,
  Database,
  MessageSquare,
  Loader2,
  Trash2,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

function App() {
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState(null);
  const [querying, setQuerying] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [queryError, setQueryError] = useState(null);
  const [exportError, setExportError] = useState(null);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [queryHistory, setQueryHistory] = useState([]);
  const [activeTab, setActiveTab] = useState("upload");
  const fileInputRef = useRef(null);
  const uploadProgressTimerRef = useRef(null);

  const formatBytes = (bytes) => {
    if (!Number.isFinite(bytes)) return "";
    const units = ["B", "KB", "MB", "GB"];
    let i = 0;
    let value = bytes;
    while (value >= 1024 && i < units.length - 1) {
      value /= 1024;
      i += 1;
    }
    const decimals = i === 0 ? 0 : 1;
    return `${value.toFixed(decimals)} ${units[i]}`;
  };

  const stopUploadProgressSimulation = () => {
    if (uploadProgressTimerRef.current) {
      window.clearInterval(uploadProgressTimerRef.current);
      uploadProgressTimerRef.current = null;
    }
  };

  const startUploadProgressSimulation = () => {
    stopUploadProgressSimulation();
    setUploadProgress(8);
    uploadProgressTimerRef.current = window.setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 90) return prev;
        // Keep it feeling "alive" but never pretend we finished.
        return Math.min(90, prev + Math.max(2, Math.random() * 7));
      });
    }, 350);
  };

  const handleFile = async (selectedFile) => {
    setUploadError(null);
    setUploadSuccess(false);
    setQueryError(null);
    setExportError(null);
    setExportSuccess(false);

    if (!selectedFile) return;

    const isPdf =
      selectedFile.type === "application/pdf" ||
      selectedFile.name?.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setUploadError("Please select a PDF file only.");
      return;
    }

    // Validate file size (10MB limit)
    if (selectedFile.size > 10 * 1024 * 1024) {
      setUploadError("File size must be less than 10MB.");
      return;
    }

    setFile(selectedFile);
    setUploading(true);
    setUploadProgress(0);
    startUploadProgressSimulation();

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: "POST",
        body: formData,
      });

      if (response.ok) {
        await response.json().catch(() => ({}));
        setUploadProgress(100);
        setUploadSuccess(true);
        setActiveTab("query"); // Auto-switch to query tab after successful upload
      } else {
        const errorData = await response.json().catch(() => ({}));
        setUploadError(errorData.detail || "Upload failed. Please try again.");
        setUploadProgress(0);
      }
    } catch (error) {
      console.error("Upload error:", error);
      setUploadError("Network error. Please check your connection and try again.");
      setUploadProgress(0);
    } finally {
      stopUploadProgressSimulation();
      setUploading(false);
    }
  };

  const handleFileUpload = async (e) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;
    await handleFile(selectedFile);
    // Allow selecting the same file again.
    e.target.value = "";
  };

  const handleQuery = async () => {
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion || querying || uploading) return;

    setQueryError(null);
    setAnswer(null);

    setQuerying(true);
    setAnalyzing(true);
    try {
      const response = await fetch(`${API_BASE_URL}/query`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question: trimmedQuestion }),
      });

      if (response.ok) {
        const result = await response.json();
        setAnswer(result);
        setQueryHistory((prev) => [
          {
            id: Date.now(),
            question: trimmedQuestion,
            result,
            at: new Date().toLocaleString(),
          },
          ...prev,
        ].slice(0, 8));
      } else {
        const errorData = await response.json().catch(() => ({}));
        setQueryError(errorData.detail || "Query failed. Please try again.");
      }
    } catch (error) {
      console.error("Query error:", error);
      setQueryError("Network error while querying. Please try again.");
    } finally {
      setQuerying(false);
      setAnalyzing(false);
    }
  };

  const handleExport = async () => {
    setExportError(null);
    setExportSuccess(false);
    setExporting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/export-results`);

      if (response.ok) {
        const data = await response.json();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'document_results.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setExportSuccess(true);
      } else {
        console.error("Export failed");
        const errorData = await response.json().catch(() => ({}));
        setExportError(errorData.detail || "No results to export. Please upload a document first.");
      }
    } catch (error) {
      console.error("Export error:", error);
      setExportError("Export failed. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  const clearSelectedFile = () => {
    setFile(null);
    setUploadProgress(0);
    setUploadSuccess(false);
    setUploadError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const selectHistoryItem = (item) => {
    setQuestion(item.question);
    setAnswer(item.result);
    setQueryError(null);
    setActiveTab("query");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-blue-950 p-4">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl font-bold text-slate-100 mb-2">
            Multimodal Doc AI
          </h1>
          <p className="text-lg text-slate-300">
            Upload documents, extract insights with AI agents
          </p>
        </motion.div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="upload" className="gap-2">
              <Upload className="h-4 w-4" /> Upload
            </TabsTrigger>
            <TabsTrigger value="query" className="gap-2">
              <Search className="h-4 w-4" /> Query
            </TabsTrigger>
            <TabsTrigger value="agents" className="gap-2">
              <Brain className="h-4 w-4" /> Agents
            </TabsTrigger>
            <TabsTrigger value="validation" className="gap-2">
              <ShieldCheck className="h-4 w-4" /> Validation
            </TabsTrigger>
          </TabsList>

          {/* Upload Tab */}
          <TabsContent value="upload">
            <Card className="rounded-2xl shadow-lg bg-card/60 backdrop-blur border-white/10">
              <CardContent className="p-6">
                <div className="text-center mb-6">
                  <UploadCloud className="mx-auto h-12 w-12 text-blue-600 mb-4" />
                  <h3 className="text-xl font-semibold mb-2">Upload your PDF</h3>
                  <p className="text-sm text-slate-300">
                    Drag & drop a PDF or choose a file. We’ll extract text, tables, and entities using OCR + CV.
                  </p>
                </div>

                <div
                  className={[
                    "relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors",
                    dragActive ? "border-blue-400 bg-blue-950/40" : "border-white/15 bg-white/5",
                    uploading ? "opacity-60 pointer-events-none" : "",
                  ].join(" ")}
                  onDragEnter={(e) => {
                    e.preventDefault();
                    if (uploading) return;
                    setDragActive(true);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (uploading) return;
                    setDragActive(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    if (uploading) return;
                    setDragActive(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (uploading) return;
                    setDragActive(false);
                    const selectedFile = e.dataTransfer.files?.[0];
                    if (selectedFile) handleFile(selectedFile);
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Upload PDF by drag and drop"
                  onKeyDown={(e) => {
                    if (e.key !== "Enter" || uploading) return;
                    fileInputRef.current?.click();
                  }}
                >
                  <div className="flex items-center gap-2">
                    <Upload className="h-5 w-5 text-blue-600" />
                    <span className="text-sm font-medium text-slate-100">
                      {dragActive ? "Drop to upload" : "Drag & drop PDF here"}
                    </span>
                  </div>
                  <div className="mt-2 text-xs text-slate-400">
                    or choose from your device
                  </div>
                  <div className="mt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      className="gap-2"
                    >
                      <UploadCloud className="h-4 w-4" />
                      Choose PDF
                    </Button>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf"
                    onChange={handleFileUpload}
                    className="hidden"
                    disabled={uploading}
                  />
                </div>

                {file && (
                  <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-100 truncate">
                        Selected: {file.name}
                      </div>
                      <div className="text-xs text-slate-400">
                        {formatBytes(file.size)}
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={clearSelectedFile}
                      disabled={uploading}
                      className="gap-2 text-slate-200"
                    >
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </Button>
                  </div>
                )}

                {uploading && (
                  <div className="mt-4">
                    <Progress value={uploadProgress} className="w-full" />
                    <p className="text-sm text-slate-200 mt-2">
                      Processing document... {Math.round(uploadProgress)}%
                    </p>
                  </div>
                )}

                {uploadError && (
                  <div className="mt-4">
                    <div className="flex items-start gap-2 text-sm text-red-700">
                      <AlertTriangle className="h-4 w-4 mt-0.5" />
                      <p>{uploadError}</p>
                    </div>
                  </div>
                )}

                {uploadSuccess && !uploading && (
                  <div className="mt-4">
                    <div className="flex items-start gap-2 text-sm text-green-700">
                      <CheckCircle2 className="h-4 w-4 mt-0.5" />
                      <p>
                        Document uploaded successfully! You can now query your document.
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Query Tab */}
          <TabsContent value="query">
            <Card className="rounded-2xl shadow-lg bg-card/60 backdrop-blur border-white/10">
              <CardContent className="p-6">
                <div className="flex items-center gap-2 text-lg font-semibold mb-1">
                  <Search className="h-5 w-5 text-slate-200" />
                  Query your document
                </div>
                <p className="text-sm text-slate-300 mb-4">
                  Ask questions about your uploaded document using RAG
                </p>
                <div className="flex gap-2 mb-3">
                  <Input
                    placeholder="Enter your question..."
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleQuery();
                    }}
                  />
                  <Button onClick={handleQuery} disabled={querying || uploading || !question.trim()} className="gap-2">
                    {querying ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Querying...
                      </>
                    ) : (
                      "Ask"
                    )}
                  </Button>
                </div>

                {queryError && (
                  <div className="mb-4">
                    <div className="flex items-start gap-2 text-sm text-red-700">
                      <AlertTriangle className="h-4 w-4 mt-0.5" />
                      <p>{queryError}</p>
                    </div>
                  </div>
                )}

                {analyzing && !queryError && (
                  <div className="mb-4">
                    <p className="text-sm text-blue-700 flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      System is analyzing your query...
                    </p>
                  </div>
                )}

                {answer && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="grid gap-3"
                  >
                    <Card className="rounded-xl">
                      <CardContent className="p-4">
                        <div className="font-semibold">Answer</div>
                        <div className="text-sm whitespace-pre-wrap break-words">{answer.answer}</div>
                      </CardContent>
                    </Card>

                    <Card className="rounded-xl">
                      <CardContent className="p-4">
                        <div className="font-semibold">Confidence</div>
                        <div className="mt-2">
                          <Progress value={(answer.confidence || 0) * 100} />
                          <div className="text-xs text-slate-400 mt-2">
                            {Math.round((answer.confidence || 0) * 100)}%
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="rounded-xl">
                      <CardContent className="p-4">
                        <div className="font-semibold">Validated By</div>
                        <div className="text-sm">
                          {answer.validated_by?.join(", ")}
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="rounded-xl">
                      <CardContent className="p-4">
                        <div className="font-semibold">Source Chunks</div>
                        <div className="text-sm max-h-40 overflow-auto whitespace-pre-wrap">
                          {Array.isArray(answer.source_chunks)
                            ? answer.source_chunks.join("\n---\n")
                            : ""}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}

                {queryHistory.length > 0 && (
                  <div className="mt-6">
                    <Card className="rounded-xl">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between gap-3 mb-3">
                          <div className="font-semibold">Recent Questions</div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setQueryHistory([])}
                            disabled={querying}
                          >
                            Clear
                          </Button>
                        </div>
                        <div className="space-y-2">
                          {queryHistory.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              className="w-full text-left rounded-lg border border-white/10 bg-white/5 px-3 py-2 hover:bg-white/10 transition-colors"
                              onClick={() => selectHistoryItem(item)}
                            >
                              <div className="flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="text-sm font-medium text-slate-100 truncate">
                                    {item.question}
                                  </div>
                                  <div className="text-xs text-slate-400">{item.at}</div>
                                </div>
                                <div className="text-xs text-slate-300 whitespace-nowrap">
                                  {Math.round((item.result?.confidence || 0) * 100)}%
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Agents Tab */}
          <TabsContent value="agents">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <AgentBox
                title="Text Agent"
                desc="Extracts and processes textual content from documents"
                icon={<FileText />}
              />
              <AgentBox
                title="Vision Agent"
                desc="Analyzes images, charts, and visual elements"
                icon={<Eye />}
              />
              <AgentBox
                title="Fusion Agent"
                desc="Combines text and vision insights for comprehensive analysis"
                icon={<Brain />}
              />
              <AgentBox
                title="Validation Agent"
                desc="Ensures accuracy and consistency of extracted information"
                icon={<ShieldCheck />}
              />
              <AgentBox
                title="OCR Engine"
                desc="Converts scanned text and images to machine-readable format"
                icon={<Database />}
              />
              <AgentBox
                title="LLM Service"
                desc="Generates intelligent responses and insights"
                icon={<MessageSquare />}
              />
            </div>
          </TabsContent>

          {/* Validation Tab */}
          <TabsContent value="validation">
            <Card className="rounded-2xl shadow-lg bg-card/60 backdrop-blur border-white/10">
              <CardContent className="p-6 grid gap-4">
                <div className="flex items-center gap-2 text-lg font-semibold">
                  <ShieldCheck /> Human Review + Confidence
                </div>
                <p className="text-sm">
                  Review extracted entities, tables, and answers. Low confidence
                  results can be flagged for manual verification.
                </p>
                <Button variant="outline" onClick={handleExport} disabled={exporting}>
                  {exporting ? "Exporting..." : "Export Results JSON"}
                </Button>

                {exportError && (
                  <div className="flex items-start gap-2 text-sm text-red-700">
                    <AlertTriangle className="h-4 w-4 mt-0.5" />
                    <p>{exportError}</p>
                  </div>
                )}
                {exportSuccess && !exporting && (
                  <div className="flex items-start gap-2 text-sm text-green-700">
                    <CheckCircle2 className="h-4 w-4 mt-0.5" />
                    <p>Export started. Your "document_results.json" file should download shortly.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function AgentBox({ title, desc, icon }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 260, damping: 20 }}
    >
      <Card className="rounded-xl hover:shadow-md transition-shadow">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-2">
            {icon}
            <div className="font-semibold">{title}</div>
          </div>
          <div className="text-sm">{desc}</div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export default App;
