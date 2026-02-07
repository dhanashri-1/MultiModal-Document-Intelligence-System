import React, { useState } from "react";
import { motion } from "framer-motion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./components/ui/tabs";
import { Card, CardContent } from "./components/ui/card";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { Progress } from "./components/ui/progress";
import {
  Upload,
  Search,
  FileText,
  Eye,
  ShieldCheck,
  Zap,
  Brain,
  Database,
  MessageSquare,
} from "lucide-react";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

function App() {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState(null);
  const [querying, setQuerying] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [queryHistory, setQueryHistory] = useState([]);
  const [activeTab, setActiveTab] = useState("upload");

  const handleFileUpload = async (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    // Validate file type
    if (!selectedFile.type.includes('pdf')) {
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
    setUploadError(null);
    setUploadSuccess(false);

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: "POST",
        body: formData,
      });

      if (response.ok) {
        const result = await response.json();
        setUploadProgress(100);
        setUploadSuccess(true);
        setActiveTab("query"); // Auto-switch to query tab after successful upload
        console.log("Upload successful:", result);
      } else {
        const errorData = await response.json().catch(() => ({}));
        setUploadError(errorData.detail || "Upload failed. Please try again.");
      }
    } catch (error) {
      console.error("Upload error:", error);
      setUploadError("Network error. Please check your connection and try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleQuery = async () => {
    if (!question.trim()) return;

    setQuerying(true);
    setAnalyzing(true);
    try {
      const response = await fetch(`${API_BASE_URL}/query`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question }),
      });

      if (response.ok) {
        const result = await response.json();
        setAnswer(result);
      } else {
        console.error("Query failed");
      }
    } catch (error) {
      console.error("Query error:", error);
    } finally {
      setQuerying(false);
      setAnalyzing(false);
    }
  };

  const handleExport = async () => {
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
      } else {
        console.error("Export failed");
        alert("No results to export. Please upload a document first.");
      }
    } catch (error) {
      console.error("Export error:", error);
      alert("Export failed. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Multimodal Doc AI
          </h1>
          <p className="text-lg text-gray-600">
            Upload documents, extract insights with AI agents
          </p>
        </motion.div>

        <Tabs defaultValue="upload" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="upload">Upload</TabsTrigger>
            <TabsTrigger value="query">Query</TabsTrigger>
            <TabsTrigger value="agents">Agents</TabsTrigger>
            <TabsTrigger value="validation">Validation</TabsTrigger>
          </TabsList>

          {/* Upload Tab */}
          <TabsContent value="upload">
            <Card className="rounded-2xl shadow">
              <CardContent className="p-6">
                <div className="text-center">
                  <Upload className="mx-auto h-12 w-12 text-blue-500 mb-4" />
                  <h3 className="text-xl font-semibold mb-2">Upload Document</h3>
                  <p className="text-sm text-gray-600 mb-4">
                    Upload a PDF to extract text, tables, and entities using OCR + CV
                  </p>
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="file-upload"
                  />
                  <label
                    htmlFor="file-upload"
                    className="inline-block px-4 py-2 bg-blue-500 text-white rounded-lg cursor-pointer hover:bg-blue-600"
                  >
                    Choose PDF
                  </label>
                  {file && (
                    <p className="mt-2 text-sm text-gray-700">
                      Selected: {file.name}
                    </p>
                  )}
                  {uploading && (
                    <div className="mt-4">
                      <Progress value={uploadProgress} className="w-full" />
                      <p className="text-sm text-gray-600 mt-2">
                        Processing document...
                      </p>
                    </div>
                  )}
                  {uploadError && (
                    <div className="mt-4">
                      <p className="text-sm text-red-600">
                        {uploadError}
                      </p>
                    </div>
                  )}
                  {uploadSuccess && !uploading && (
                    <div className="mt-4">
                      <p className="text-sm text-green-600">
                        Document uploaded successfully! You can now query your document.
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Query Tab */}
          <TabsContent value="query">
            <Card className="rounded-2xl shadow">
              <CardContent className="p-6">
                <div className="flex items-center gap-2 text-lg font-semibold mb-4">
                  <Search /> Query Document
                </div>
                <p className="text-sm text-gray-600 mb-4">
                  Ask questions about your uploaded document using RAG
                </p>
                <div className="flex gap-2 mb-4">
                  <Input
                    placeholder="Enter your question..."
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && handleQuery()}
                  />
                  <Button onClick={handleQuery} disabled={querying}>
                    {querying ? "Querying..." : "Ask"}
                  </Button>
                </div>
                {analyzing && (
                  <div className="mb-4">
                    <p className="text-sm text-blue-600">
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
                        <div>{answer.answer}</div>
                      </CardContent>
                    </Card>

                    <Card className="rounded-xl">
                      <CardContent className="p-4">
                        <div className="font-semibold">Confidence</div>
                        <Progress value={(answer.confidence || 0) * 100} />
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
                          {answer.source_chunks?.join("\n---\n")}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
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
            <Card className="rounded-2xl shadow">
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
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function Feature({ label, icon }) {
  return (
    <Card className="rounded-xl">
      <CardContent className="p-4 flex flex-col items-center gap-2 text-sm">
        {icon}
        {label}
      </CardContent>
    </Card>
  );
}

function AgentBox({ title, desc, icon }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
    >
      <Card className="rounded-xl">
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
