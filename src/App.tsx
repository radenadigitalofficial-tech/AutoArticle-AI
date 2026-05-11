import { useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import ReactMarkdown from "react-markdown";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { asBlob } from "html-docx-js-typescript";
import { 
  PenTool, 
  Settings, 
  Download, 
  Copy, 
  Check, 
  Loader2, 
  Sparkles, 
  FileText, 
  Globe, 
  Type, 
  MessageSquare,
  RefreshCw,
  Trash2,
  Search,
  Hash,
  X,
  Image as ImageIcon,
  Zap,
  Share2,
  FileCode,
  FileJson,
  File as FileIcon,
  Send,
  Facebook,
  MessageCircle,
  AtSign
} from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

import { generateArticle, ArticleOptions, suggestKeywords, generateThumbnail } from "@/services/gemini";

export default function App() {
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState("Informatif");
  const [style, setStyle] = useState("Formal");
  const [length, setLength] = useState<"short" | "medium" | "long">("medium");
  const [language, setLanguage] = useState("Bahasa Indonesia");
  const [targetAudience, setTargetAudience] = useState("");
  const [keywords, setKeywords] = useState<string[]>([]);
  const [includeImage, setIncludeImage] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSuggestingKeywords, setIsSuggestingKeywords] = useState(false);
  const [article, setArticle] = useState<string | null>(null);
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const articleRef = useRef<HTMLDivElement>(null);

  const handleGenerate = async () => {
    if (!topic.trim()) return;

    setIsGenerating(true);
    setError(null);
    setArticle(null);
    setThumbnail(null);

    try {
      const options: ArticleOptions = {
        topic,
        tone,
        style,
        length,
        language,
        targetAudience: targetAudience.trim() || undefined,
        keywords: keywords.length > 0 ? keywords : undefined,
      };

      // Generate article and thumbnail in parallel if image is requested
      const articlePromise = generateArticle(options);
      const thumbnailPromise = includeImage ? generateThumbnail(topic) : Promise.resolve(null);

      const [articleResult, thumbnailResult] = await Promise.all([
        articlePromise,
        thumbnailPromise
      ]);

      setArticle(articleResult);
      setThumbnail(thumbnailResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan yang tidak diketahui.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRegenerateImage = async () => {
    if (!topic.trim()) return;
    setIsGenerating(true);
    try {
      const result = await generateThumbnail(topic);
      setThumbnail(result);
    } catch (err) {
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSuggestKeywords = async () => {
    if (!topic.trim()) return;
    setIsSuggestingKeywords(true);
    try {
      const suggested = await suggestKeywords(topic);
      setKeywords(suggested);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSuggestingKeywords(false);
    }
  };

  const addKeyword = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && e.currentTarget.value.trim()) {
      const newKeyword = e.currentTarget.value.trim();
      if (!keywords.includes(newKeyword)) {
        setKeywords([...keywords, newKeyword]);
      }
      e.currentTarget.value = "";
    }
  };

  const removeKeyword = (index: number) => {
    setKeywords(keywords.filter((_, i) => i !== index));
  };

  const handleCopy = () => {
    if (!article) return;
    navigator.clipboard.writeText(article);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadFile = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownload = async (format: "md" | "pdf" | "docx" | "png" | "txt") => {
    if (!article || !articleRef.current) return;
    const filename = `${topic.replace(/\s+/g, "-").toLowerCase()}-article`;

    switch (format) {
      case "md":
        downloadFile(new Blob([article], { type: "text/markdown" }), `${filename}.md`);
        break;
      case "txt":
        downloadFile(new Blob([article], { type: "text/plain" }), `${filename}.txt`);
        break;
      case "pdf":
        const pdf = new jsPDF("p", "mm", "a4");
        
        // Hide UI elements during capture
        const canvas = await html2canvas(articleRef.current, { 
          scale: 2, 
          useCORS: true,
          logging: false,
          scrollY: -window.scrollY,
          onclone: (clonedDoc) => {
            // Fix for html2canvas not supporting oklch (common in Tailwind 4)
            const styleTags = clonedDoc.getElementsByTagName("style");
            for (let i = 0; i < styleTags.length; i++) {
              try {
                styleTags[i].innerHTML = styleTags[i].innerHTML.replace(/oklch\([^)]+\)/g, "hsl(0, 0%, 50%)");
              } catch (e) {
                console.warn("Failed to clean style tag", e);
              }
            }

            const elements = clonedDoc.getElementsByTagName("*");
            for (let i = 0; i < elements.length; i++) {
              const el = elements[i] as HTMLElement;
              
              // Hide action buttons and social share bar from PDF
              if (el.innerText === "Ganti Gambar" || el.innerText.includes("Bagikan artikel ini ke")) {
                el.style.display = "none";
              }
              
              const inlineStyle = el.getAttribute("style");
              if (inlineStyle && inlineStyle.toLowerCase().includes("oklch")) {
                el.setAttribute("style", inlineStyle.replace(/oklch\([^)]+\)/g, "hsl(0, 0%, 50%)"));
              }

              const style = window.getComputedStyle(el);
              const colorProps = ["color", "backgroundColor", "borderColor", "borderTopColor", "borderRightColor", "borderBottomColor", "borderLeftColor", "outlineColor", "textDecorationColor", "fill", "stroke"];

              colorProps.forEach(prop => {
                try {
                  const val = style.getPropertyValue(prop);
                  if (val && val.toLowerCase().includes("oklch")) {
                    if (prop === "color" || prop === "stroke" || prop === "fill") {
                      el.style.setProperty(prop, "#334155", "important");
                    } else if (prop === "backgroundColor") {
                      if (val.includes("0 0 0") || val.includes("0% 0% 0%")) {
                        el.style.setProperty(prop, "transparent", "important");
                      } else {
                        el.style.setProperty(prop, "#ffffff", "important");
                      }
                    } else {
                      el.style.setProperty(prop, "#e2e8f0", "important");
                    }
                  }
                } catch (e) {}
              });
            }
          }
        });

        const imgData = canvas.toDataURL("image/png");
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        const imgWidth = canvas.width;
        const imgHeight = canvas.height;
        const ratio = pdfWidth / (imgWidth / 2); // Divide by scale
        const pdfHeight = (imgHeight / 2) * ratio;
        
        let heightLeft = pdfHeight;
        let position = 0;

        // Add pages loop
        pdf.addImage(imgData, "PNG", 0, position, pdfWidth, pdfHeight);
        heightLeft -= pageHeight;

        while (heightLeft > 0) {
          position = heightLeft - pdfHeight;
          pdf.addPage();
          pdf.addImage(imgData, "PNG", 0, position, pdfWidth, pdfHeight);
          heightLeft -= pageHeight;
        }

        pdf.save(`${filename}.pdf`);
        break;
      case "docx":
        const htmlContent = `<!DOCTYPE html><html><body>${articleRef.current.innerHTML}</body></html>`;
        const docxBlob = await asBlob(htmlContent) as Blob;
        downloadFile(docxBlob, `${filename}.docx`);
        break;
      case "png":
        const imageCanvas = await html2canvas(articleRef.current, { 
          scale: 2, 
          useCORS: true,
          onclone: (clonedDoc) => {
            // 1. Clean up style tags
            const styleTags = clonedDoc.getElementsByTagName("style");
            for (let i = 0; i < styleTags.length; i++) {
              try {
                styleTags[i].innerHTML = styleTags[i].innerHTML.replace(/oklch\([^)]+\)/g, "hsl(0, 0%, 50%)");
              } catch (e) {
                console.warn("Failed to clean style tag", e);
              }
            }

            // 2. Clean up inline styles and computed styles
            const elements = clonedDoc.getElementsByTagName("*");
            for (let i = 0; i < elements.length; i++) {
              const el = elements[i] as HTMLElement;
              
              const inlineStyle = el.getAttribute("style");
              if (inlineStyle && inlineStyle.toLowerCase().includes("oklch")) {
                el.setAttribute("style", inlineStyle.replace(/oklch\([^)]+\)/g, "hsl(0, 0%, 50%)"));
              }

              const style = window.getComputedStyle(el);
              const colorProps = [
                "color", 
                "backgroundColor", 
                "borderColor", 
                "borderTopColor", 
                "borderRightColor", 
                "borderBottomColor", 
                "borderLeftColor",
                "outlineColor",
                "textDecorationColor",
                "fill",
                "stroke"
              ];

              colorProps.forEach(prop => {
                try {
                  const val = style.getPropertyValue(prop);
                  if (val && val.toLowerCase().includes("oklch")) {
                    if (prop === "color" || prop === "stroke" || prop === "fill") {
                      el.style.setProperty(prop, "#334155", "important");
                    } else if (prop === "backgroundColor") {
                      if (val.includes("0 0 0") || val.includes("0% 0% 0%")) {
                         el.style.setProperty(prop, "transparent", "important");
                      } else {
                         el.style.setProperty(prop, "#ffffff", "important");
                      }
                    } else {
                      el.style.setProperty(prop, "#e2e8f0", "important");
                    }
                  }
                } catch (e) {
                  // Ignore
                }
              });
            }
          }
        });
        imageCanvas.toBlob((blob) => {
          if (blob) downloadFile(blob, `${filename}.png`);
        });
        break;
    }
  };

  const handleShare = (platform: "whatsapp" | "facebook" | "telegram" | "threads") => {
    if (!article) return;
    const text = encodeURIComponent(`Baca artikel menarik ini: ${topic}\n\n${article.substring(0, 200)}...`);
    const url = encodeURIComponent(window.location.href);

    let shareUrl = "";
    switch (platform) {
      case "whatsapp":
        shareUrl = `https://wa.me/?text=${text}`;
        break;
      case "facebook":
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${url}`;
        break;
      case "telegram":
        shareUrl = `https://t.me/share/url?url=${url}&text=${text}`;
        break;
      case "threads":
        shareUrl = `https://www.threads.net/intent/post?text=${text}`;
        break;
    }
    window.open(shareUrl, "_blank");
  };

  const handleClear = () => {
    setTopic("");
    setArticle(null);
    setError(null);
    setKeywords([]);
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#111827] selection:bg-primary/10">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-white/80 backdrop-blur-md">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
              <PenTool className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">AutoArticle AI</h1>
              <p className="text-xs text-muted-foreground">Cerdas. Cepat. Berkualitas.</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="rounded-full">
              <Settings className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto grid grid-cols-1 gap-8 px-4 py-8 lg:grid-cols-12">
        {/* Sidebar Options */}
        <div className="lg:col-span-4">
          <Card className="sticky top-24 border-none shadow-xl shadow-black/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Sparkles className="h-5 w-5 text-primary" />
                Konfigurasi Artikel
              </CardTitle>
              <CardDescription>
                Sesuaikan gaya, nada, dan SEO untuk hasil terbaik.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="topic">Topik Artikel</Label>
                <Textarea
                  id="topic"
                  placeholder="Contoh: Manfaat meditasi untuk kesehatan mental..."
                  className="min-h-[80px] resize-none focus-visible:ring-primary"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="style">Gaya Penulisan</Label>
                  <Select value={style} onValueChange={setStyle}>
                    <SelectTrigger id="style" className="focus:ring-primary">
                      <SelectValue placeholder="Pilih gaya" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Formal">Formal</SelectItem>
                      <SelectItem value="Informal">Informal</SelectItem>
                      <SelectItem value="Persuasif">Persuasif</SelectItem>
                      <SelectItem value="Bersahabat">Bersahabat</SelectItem>
                      <SelectItem value="Santai">Santai</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tone">Nada Konten</Label>
                  <Select value={tone} onValueChange={setTone}>
                    <SelectTrigger id="tone" className="focus:ring-primary">
                      <SelectValue placeholder="Pilih nada" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Informatif">Informatif</SelectItem>
                      <SelectItem value="Menghibur">Menghibur</SelectItem>
                      <SelectItem value="Edukatif">Edukatif</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="length">Panjang</Label>
                  <Select value={length} onValueChange={(v: any) => setLength(v)}>
                    <SelectTrigger id="length" className="focus:ring-primary">
                      <SelectValue placeholder="Pilih panjang" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="short">Pendek</SelectItem>
                      <SelectItem value="medium">Sedang</SelectItem>
                      <SelectItem value="long">Panjang</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="language">Bahasa</Label>
                  <Select value={language} onValueChange={setLanguage}>
                    <SelectTrigger id="language" className="focus:ring-primary">
                      <SelectValue placeholder="Pilih bahasa" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Bahasa Indonesia">Bahasa Indonesia</SelectItem>
                      <SelectItem value="English">English</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="flex items-center gap-2">
                    <Search className="h-4 w-4 text-primary" />
                    SEO Keywords
                  </Label>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-7 text-xs text-primary hover:text-primary/80"
                    onClick={handleSuggestKeywords}
                    disabled={isSuggestingKeywords || !topic.trim()}
                  >
                    {isSuggestingKeywords ? <Loader2 className="h-3 w-3 animate-spin" /> : "Saran AI"}
                  </Button>
                </div>
                <div className="space-y-2">
                  <Input 
                    placeholder="Tekan Enter untuk menambah..." 
                    onKeyDown={addKeyword}
                    className="h-9 focus-visible:ring-primary"
                  />
                  <div className="flex flex-wrap gap-2 min-h-[40px] p-2 rounded-lg bg-slate-50 border border-dashed">
                    {keywords.length === 0 && (
                      <span className="text-xs text-muted-foreground italic">Belum ada kata kunci...</span>
                    )}
                    {keywords.map((kw, i) => (
                      <Badge key={i} variant="secondary" className="flex items-center gap-1 bg-white border shadow-sm">
                        <Hash className="h-3 w-3 opacity-50" />
                        {kw}
                        <button onClick={() => removeKeyword(i)} className="hover:text-destructive">
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="audience">Target Audiens (Opsional)</Label>
                <Input
                  id="audience"
                  placeholder="Contoh: Mahasiswa, Pebisnis Muda..."
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  className="focus-visible:ring-primary"
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-dashed p-3 bg-slate-50">
                <div className="flex items-center gap-2">
                  <ImageIcon className="h-4 w-4 text-primary" />
                  <Label htmlFor="includeImage" className="text-sm font-medium cursor-pointer">Buat Thumbnail AI</Label>
                </div>
                <input 
                  type="checkbox" 
                  id="includeImage"
                  checked={includeImage}
                  onChange={(e) => setIncludeImage(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                />
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-3">
              <Button 
                className="w-full h-12 text-lg font-semibold shadow-lg shadow-primary/20 transition-all hover:scale-[1.02]" 
                onClick={handleGenerate}
                disabled={isGenerating || !topic.trim()}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Menghasilkan...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-5 w-5" />
                    Buat Artikel SEO
                  </>
                )}
              </Button>
              {article && (
                <Button variant="outline" className="w-full" onClick={handleClear}>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Bersihkan
                </Button>
              )}
            </CardFooter>
          </Card>
        </div>

        {/* Main Content Area */}
        <div className="lg:col-span-8">
          <AnimatePresence mode="wait">
            {!article && !isGenerating && !error && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-muted-foreground/20 bg-white/50 p-12 text-center h-full min-h-[500px]"
              >
                <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/5 text-primary">
                  <FileText className="h-10 w-10" />
                </div>
                <h2 className="mb-2 text-2xl font-bold">Optimalkan Konten Anda</h2>
                <p className="max-w-md text-muted-foreground">
                  Pilih gaya, nada, dan tambahkan kata kunci SEO untuk menghasilkan artikel yang tidak hanya enak dibaca, tapi juga mudah ditemukan di mesin pencari.
                </p>
              </motion.div>
            )}

            {isGenerating && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-6"
              >
                <Card className="border-none shadow-xl shadow-black/5">
                  <CardHeader className="space-y-4">
                    <Skeleton className="h-10 w-3/4" />
                    <div className="flex gap-2">
                      <Skeleton className="h-5 w-20" />
                      <Skeleton className="h-5 w-24" />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-5/6" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-4/5" />
                    <div className="pt-4">
                      <Skeleton className="h-40 w-full" />
                    </div>
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-full" />
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {error && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="rounded-2xl border border-destructive/20 bg-destructive/5 p-8 text-center"
              >
                <h3 className="mb-2 text-lg font-bold text-destructive">Ups! Terjadi Kesalahan</h3>
                <p className="text-muted-foreground">{error}</p>
                <Button variant="outline" className="mt-4 border-destructive/20 hover:bg-destructive/10" onClick={handleGenerate}>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Coba Lagi
                </Button>
              </motion.div>
            )}

            {article && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="px-3 py-1">
                      <Globe className="mr-1 h-3 w-3" />
                      {language}
                    </Badge>
                    <Badge variant="secondary" className="px-3 py-1">
                      <Type className="mr-1 h-3 w-3" />
                      {style}
                    </Badge>
                    <Badge variant="secondary" className="px-3 py-1">
                      <MessageSquare className="mr-1 h-3 w-3" />
                      {tone}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={handleCopy} className="h-9">
                      {copied ? <Check className="mr-2 h-4 w-4 text-green-500" /> : <Copy className="mr-2 h-4 w-4" />}
                      {copied ? "Tersalin" : "Salin"}
                    </Button>
                    
                    <DropdownMenu>
                      <DropdownMenuTrigger className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-9")}>
                        <Download className="mr-2 h-4 w-4" />
                        Unduh
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuGroup>
                          <DropdownMenuLabel>Pilih Format</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => handleDownload("docx")}>
                            <FileIcon className="mr-2 h-4 w-4" />
                            Word (.docx)
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDownload("pdf")}>
                            <FileCode className="mr-2 h-4 w-4" />
                            PDF (.pdf)
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDownload("png")}>
                            <ImageIcon className="mr-2 h-4 w-4" />
                            Gambar (.png)
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDownload("txt")}>
                            <FileText className="mr-2 h-4 w-4" />
                            Notepad (.txt)
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDownload("md")}>
                            <FileJson className="mr-2 h-4 w-4" />
                            Markdown (.md)
                          </DropdownMenuItem>
                        </DropdownMenuGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>

                    <DropdownMenu>
                      <DropdownMenuTrigger className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-9")}>
                        <Share2 className="mr-2 h-4 w-4" />
                        Share
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuGroup>
                          <DropdownMenuLabel>Bagikan ke</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => handleShare("whatsapp")}>
                            <MessageCircle className="mr-2 h-4 w-4 text-green-500" />
                            WhatsApp
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleShare("facebook")}>
                            <Facebook className="mr-2 h-4 w-4 text-blue-600" />
                            Facebook
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleShare("telegram")}>
                            <Send className="mr-2 h-4 w-4 text-sky-500" />
                            Telegram
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleShare("threads")}>
                            <AtSign className="mr-2 h-4 w-4 text-black" />
                            Threads
                          </DropdownMenuItem>
                        </DropdownMenuGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                <Card className="border-none shadow-2xl shadow-black/5 overflow-hidden">
                  <div ref={articleRef} className="bg-white">
                    {thumbnail && (
                      <div className="relative group">
                        <img 
                          src={thumbnail} 
                          alt="Article Thumbnail" 
                          className="w-full aspect-video object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button 
                            variant="secondary" 
                            size="sm" 
                            className="bg-white/90 backdrop-blur shadow-sm"
                            onClick={handleRegenerateImage}
                            disabled={isGenerating}
                          >
                            <RefreshCw className={`mr-2 h-4 w-4 ${isGenerating ? 'animate-spin' : ''}`} />
                            Ganti Gambar
                          </Button>
                        </div>
                      </div>
                    )}
                    <CardContent className="p-8 md:p-12">
                      <div className="prose prose-slate max-w-none prose-headings:font-bold prose-headings:tracking-tight prose-p:text-slate-600 prose-p:leading-relaxed prose-li:text-slate-600">
                        <ReactMarkdown>{article}</ReactMarkdown>
                      </div>
                    </CardContent>
                    <div className="border-t p-6 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="text-sm font-medium text-slate-500 flex items-center gap-2">
                        <Share2 className="h-4 w-4" />
                        Bagikan artikel ini ke:
                      </div>
                      <div className="flex flex-wrap justify-center gap-2">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="bg-white hover:bg-[#25D366]/10 hover:text-[#25D366] hover:border-[#25D366]/30 transition-all"
                          onClick={() => handleShare("whatsapp")}
                        >
                          <MessageCircle className="mr-2 h-4 w-4" />
                          WhatsApp
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="bg-white hover:bg-[#1877F2]/10 hover:text-[#1877F2] hover:border-[#1877F2]/30 transition-all"
                          onClick={() => handleShare("facebook")}
                        >
                          <Facebook className="mr-2 h-4 w-4" />
                          Facebook
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="bg-white hover:bg-[#0088cc]/10 hover:text-[#0088cc] hover:border-[#0088cc]/30 transition-all"
                          onClick={() => handleShare("telegram")}
                        >
                          <Send className="mr-2 h-4 w-4" />
                          Telegram
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>

                <div className="flex justify-center pb-8">
                  <Button variant="ghost" className="text-muted-foreground hover:text-primary" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                    Kembali ke Atas
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t bg-white py-12">
        <div className="container mx-auto px-4 text-center">
          <div className="mb-6 flex justify-center gap-8">
            <div className="flex flex-col items-center gap-1">
              <span className="text-2xl font-bold text-primary">100%</span>
              <span className="text-xs uppercase tracking-widest text-muted-foreground">Original</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <span className="text-2xl font-bold text-primary">SEO</span>
              <span className="text-xs uppercase tracking-widest text-muted-foreground">Optimized</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <span className="text-2xl font-bold text-primary">AI</span>
              <span className="text-xs uppercase tracking-widest text-muted-foreground">Powered</span>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} AutoArticle AI. Dibuat dengan ❤️ untuk kreativitas tanpa batas.
          </p>
          <p className="mt-2 text-xs font-semibold text-primary">
            By : Radena Digital Agency
          </p>
        </div>
      </footer>
    </div>
  );
}
