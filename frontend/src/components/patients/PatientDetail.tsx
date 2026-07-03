import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from '@tanstack/react-router';
import {
  ArrowLeft,
  User,
  FileText,
  FolderOpen,
  Loader2,
  AlertCircle,
  Upload,
  Download,
  Trash2,
  Calendar,
  Phone,
  FileDown,
  X,
  History,
  Check,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ContentHeader } from '@/components/layout/ContentHeader';
import { useApi } from '@/contexts/ApiContext';
import { PatientForm } from './PatientForm';

interface Anamnese {
  id: string;
  fileUrl: string;
  fileName: string;
  active: boolean;
  createdAt: string;
  uploadedBy: {
    name: string;
  };
}

interface DocumentInfo {
  id: string;
  fileUrl: string;
  fileName: string;
  fileType: string;
  description: string | null;
  createdAt: string;
  uploadedBy: {
    name: string;
  };
}

interface Patient {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  cpf: string | null;
  birthDate: string | null;
  active: boolean;
  cep?: string | null;
  street?: string | null;
  number?: string | null;
  complement?: string | null;
  neighborhood?: string | null;
  city?: string | null;
  state?: string | null;
  anamneses: Anamnese[];
  documents: DocumentInfo[];
}

export function PatientDetail() {
  const { apiUrl } = useApi();
  const navigate = useNavigate();
  // Obtém o parâmetro da rota de forma flexível
  const { id } = useParams({ strict: false }) as { id: string };

  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Tab State
  const [activeTab, setActiveTab] = useState<'dados' | 'anamnese' | 'documentos'>('dados');

  // Logged User Role Info
  const [userRole] = useState<string>(() => {
    const raw = localStorage.getItem('smiletech_user');
    if (raw) {
      try {
        return JSON.parse(raw).role || '';
      } catch {
        return '';
      }
    }
    return '';
  });

  // Modal State for Historical Anamneses
  const [historyModalOpen, setHistoryModalOpen] = useState(false);

  // Upload states
  const [anamneseFile, setAnamneseFile] = useState<File | null>(null);
  const [anamneseLoading, setAnamneseLoading] = useState(false);

  const [docFile, setDocFile] = useState<File | null>(null);
  const [docType, setDocType] = useState('EXAME');
  const [docDescription, setDocDescription] = useState('');
  const [docLoading, setDocLoading] = useState(false);

  // Delete document modal state
  const [deleteDocModalOpen, setDeleteDocModalOpen] = useState(false);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [deleteDocLoading, setDeleteDocLoading] = useState(false);

  const fetchPatientDetails = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/patients/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Paciente não encontrado.');
        }
        throw new Error('Erro ao carregar detalhes do paciente.');
      }

      const data = await response.json();
      setPatient(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao buscar dados.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [apiUrl, id]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPatientDetails();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchPatientDetails]);

  // Download seguro via streaming de arquivos
  const handleDownloadFile = async (fileType: 'anamnese' | 'document', fileId: string, fileName: string) => {
    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/patients/${id}/files/${fileType}/${fileId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Não foi possível fazer o download do arquivo.');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao baixar arquivo.';
      alert(msg);
    }
  };

  // Upload de Anamnese PDF
  const handleUploadAnamnese = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!anamneseFile) return;

    setAnamneseLoading(true);
    setError(null);
    setSuccess(null);

    const formData = new FormData();
    formData.append('file', anamneseFile);

    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/patients/${id}/anamnese`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Falha ao carregar anamnese.');
      }

      setSuccess('Ficha de anamnese enviada e atualizada com sucesso!');
      setAnamneseFile(null);
      fetchPatientDetails();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro no envio da anamnese.';
      setError(msg);
    } finally {
      setAnamneseLoading(false);
    }
  };

  // Upload de Documentos
  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docFile) return;

    setDocLoading(true);
    setError(null);
    setSuccess(null);

    const formData = new FormData();
    formData.append('file', docFile);
    formData.append('fileType', docType);
    formData.append('description', docDescription);

    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/patients/${id}/documents`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Falha ao enviar documento.');
      }

      setSuccess('Documento anexado com sucesso!');
      setDocFile(null);
      setDocDescription('');
      fetchPatientDetails();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro no envio do documento.';
      setError(msg);
    } finally {
      setDocLoading(false);
    }
  };

  // Exclusão de Documentos
  const handleDeleteDocument = async () => {
    if (!selectedDocId) return;

    setDeleteDocLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/patients/${id}/documents/${selectedDocId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Falha ao excluir documento.');
      }

      setSuccess('Documento removido com sucesso!');
      setDeleteDocModalOpen(false);
      setSelectedDocId(null);
      fetchPatientDetails();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao remover documento.';
      setError(msg);
    } finally {
      setDeleteDocLoading(false);
    }
  };

  const openDeleteDocModal = (docId: string) => {
    setSelectedDocId(docId);
    setError(null);
    setDeleteDocModalOpen(true);
  };

  const getDocTypeLabel = (type: string) => {
    switch (type) {
      case 'EXAME':
        return 'Exame';
      case 'RADIOGRAFIA':
        return 'Radiografia';
      case 'DOCUMENTO_PESSOAL':
        return 'Doc. Pessoal';
      default:
        return 'Outro';
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return new Date(date.getTime() + date.getTimezoneOffset() * 60000).toLocaleDateString('pt-BR');
    } catch {
      return dateStr;
    }
  };

  const formatDateTime = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
    } catch {
      return dateStr;
    }
  };

  const activeAnamnese = patient?.anamneses.find((a) => a.active === true);
  const inactiveAnamneses = patient?.anamneses.filter((a) => a.active === false) || [];

  if (loading && !patient) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-2 opacity-50">
        <Loader2 className="animate-spin" size={32} />
        <p className="text-sm">Carregando prontuário...</p>
      </div>
    );
  }

  if (error && !patient) {
    return (
      <div className="p-6 max-w-md mx-auto space-y-4">
        <div className="flex items-center gap-3 p-4 rounded-md bg-red-50 border border-red-200 text-red-800 dark:bg-red-950/20 dark:border-red-800 dark:text-red-300">
          <AlertCircle size={24} className="shrink-0" />
          <div>
            <h4 className="font-semibold">Erro</h4>
            <p className="text-sm">{error}</p>
          </div>
        </div>
        <Button onClick={() => navigate({ to: '/patients' })} className="w-full">
          Voltar para Lista
        </Button>
      </div>
    );
  }

  if (!patient) return null;

  return (
    <>
      <ContentHeader
        title={`Prontuário - ${patient.name}`}
        breadcrumbs={[
          { label: 'Home', href: '/dashboard' },
          { label: 'Pacientes', href: '/patients' },
          { label: 'Ficha Clínica' },
        ]}
      />

      <div className="p-6 space-y-6">
        {/* Header Profile Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6" style={{ borderColor: 'var(--st-card-border)' }}>
          <div className="flex items-start gap-4">
            <Button variant="outline" onClick={() => navigate({ to: '/patients' })} className="p-2 h-auto rounded-md">
              <ArrowLeft size={16} />
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--st-header-color)' }}>
                  {patient.name}
                </h2>
                {!patient.active && (
                  <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded text-[10px] font-semibold">
                    Inativo
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs opacity-60">
                {patient.cpf && <span className="font-mono">CPF: {patient.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')}</span>}
                {patient.phone && (
                  <span className="flex items-center gap-1">
                    <Phone size={12} />
                    {patient.phone}
                  </span>
                )}
                {patient.birthDate && (
                  <span className="flex items-center gap-1">
                    <Calendar size={12} />
                    Nasc: {formatDate(patient.birthDate)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Global feedbacks */}
        {success && (
          <div className="flex items-center gap-3 p-4 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-emerald-950/20 dark:border-emerald-800 dark:text-emerald-300 text-sm">
            <Check size={18} className="shrink-0" />
            <div className="flex-1">{success}</div>
            <button onClick={() => setSuccess(null)} className="opacity-60 hover:opacity-100">
              <X size={16} />
            </button>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-3 p-4 rounded-md bg-red-50 border border-red-200 text-red-800 dark:bg-red-950/20 dark:border-red-800 dark:text-red-300 text-sm">
            <AlertCircle size={18} className="shrink-0" />
            <div className="flex-1">{error}</div>
            <button onClick={() => setError(null)} className="opacity-60 hover:opacity-100">
              <X size={16} />
            </button>
          </div>
        )}

        {/* Tabs Bar */}
        <div className="flex border-b" style={{ borderColor: 'var(--st-card-border)' }}>
          <button
            onClick={() => setActiveTab('dados')}
            className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
              activeTab === 'dados'
                ? 'border-[var(--st-primary)] text-[var(--st-primary)]'
                : 'border-transparent opacity-60 hover:opacity-100'
            }`}
          >
            <span className="flex items-center gap-2">
              <User size={16} />
              Dados Pessoais
            </span>
          </button>
          <button
            onClick={() => setActiveTab('anamnese')}
            className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
              activeTab === 'anamnese'
                ? 'border-[var(--st-primary)] text-[var(--st-primary)]'
                : 'border-transparent opacity-60 hover:opacity-100'
            }`}
          >
            <span className="flex items-center gap-2">
              <FileText size={16} />
              Anamnese
            </span>
          </button>
          <button
            onClick={() => setActiveTab('documentos')}
            className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
              activeTab === 'documentos'
                ? 'border-[var(--st-primary)] text-[var(--st-primary)]'
                : 'border-transparent opacity-60 hover:opacity-100'
            }`}
          >
            <span className="flex items-center gap-2">
              <FolderOpen size={16} />
              Documentos & Exames
            </span>
          </button>
        </div>

        {/* Tab Contents */}
        <div
          className="rounded-lg border p-6"
          style={{
            backgroundColor: 'var(--st-card-bg)',
            borderColor: 'var(--st-card-border)',
            boxShadow: 'var(--st-card-shadow)',
          }}
        >
          {/* TAB 1: DADOS PESSOAIS */}
          {activeTab === 'dados' && (
            <PatientForm
              patientData={patient}
              onSuccess={(updated) => {
                setPatient((prev) => (prev ? { ...prev, ...updated } : prev));
                fetchPatientDetails();
              }}
            />
          )}

          {/* TAB 2: ANAMNESE */}
          {activeTab === 'anamnese' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold tracking-tight" style={{ color: 'var(--st-header-color)' }}>
                  Ficha de Anamnese (PDF)
                </h3>
                <p className="text-sm opacity-50">Ficha clínica de saúde detalhada e anamnese do paciente.</p>
              </div>

              {/* Active Anamnese Status */}
              <div className="p-4 rounded-md border" style={{ borderColor: 'var(--st-card-border)', backgroundColor: 'var(--st-content-bg)' }}>
                {activeAnamnese ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <FileText className="text-[var(--st-primary)] shrink-0 mt-0.5" size={24} />
                      <div>
                        <p className="text-sm font-medium" style={{ color: 'var(--st-header-color)' }}>
                          {activeAnamnese.fileName}
                        </p>
                        <p className="text-xs opacity-50 mt-0.5">
                          Enviado por <strong>{activeAnamnese.uploadedBy.name}</strong> em{' '}
                          {formatDateTime(activeAnamnese.createdAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {inactiveAnamneses.length > 0 && (
                        <Button
                          variant="outline"
                          onClick={() => setHistoryModalOpen(true)}
                          className="flex items-center gap-1.5 text-xs py-1 px-3 h-auto"
                        >
                          <History size={14} />
                          Ver Histórico ({inactiveAnamneses.length})
                        </Button>
                      )}
                      <Button
                        variant="teal"
                        onClick={() => handleDownloadFile('anamnese', activeAnamnese.id, activeAnamnese.fileName)}
                        className="flex items-center gap-1.5 text-xs py-1.5 px-3"
                      >
                        <Download size={14} />
                        Baixar Anamnese Ativa
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-6 opacity-50 space-y-1">
                    <FileText size={32} className="mx-auto opacity-30" />
                    <p className="text-sm font-medium">Nenhuma anamnese ativa cadastrada.</p>
                  </div>
                )}
              </div>

              {/* RBAC File Upload Section (Dentists/Admins only) */}
              {(userRole === 'ADMIN' || userRole === 'DENTIST') ? (
                <form onSubmit={handleUploadAnamnese} className="border-2 border-dashed rounded-lg p-6 max-w-xl flex flex-col items-center justify-center space-y-4" style={{ borderColor: 'var(--st-card-border)' }}>
                  <Upload size={28} className="opacity-40" />
                  <div className="text-center">
                    <p className="text-sm font-semibold">Envie ou substitua a anamnese do paciente</p>
                    <p className="text-xs opacity-40 mt-1">Apenas arquivos no formato PDF de até 10 MB.</p>
                  </div>

                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setAnamneseFile(e.target.files[0]);
                      }
                    }}
                    className="hidden"
                    id="anamnese-upload-input"
                  />
                  <label htmlFor="anamnese-upload-input">
                    <Button type="button" variant="outline" className="cursor-pointer" asChild>
                      <span>Selecionar Arquivo PDF</span>
                    </Button>
                  </label>

                  {anamneseFile && (
                    <div className="flex items-center gap-2 bg-black/5 dark:bg-white/5 py-1.5 px-3 rounded text-xs">
                      <span className="truncate max-w-[250px] font-mono">{anamneseFile.name}</span>
                      <button type="button" onClick={() => setAnamneseFile(null)} className="opacity-60 hover:opacity-100">
                        <X size={14} />
                      </button>
                    </div>
                  )}

                  {anamneseFile && (
                    <Button type="submit" variant="teal" disabled={anamneseLoading}>
                      {anamneseLoading ? (
                        <span className="flex items-center gap-1">
                          <Loader2 className="animate-spin" size={14} />
                          Enviando...
                        </span>
                      ) : (
                        'Salvar e Ativar Ficha'
                      )}
                    </Button>
                  )}
                </form>
              ) : (
                <div className="flex items-start gap-2.5 p-3.5 bg-amber-50 border border-amber-200 text-amber-800 rounded-md dark:bg-amber-950/20 dark:border-amber-800 dark:text-amber-300 text-xs max-w-xl">
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                  <span>Seu usuário com perfil de <strong>Recepcionista</strong> não possui autorização para enviar anamneses. Apenas visualização e download estão liberados.</span>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: DOCUMENTOS & EXAMES */}
          {activeTab === 'documentos' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold tracking-tight" style={{ color: 'var(--st-header-color)' }}>
                  Documentos & Exames Anexos
                </h3>
                <p className="text-sm opacity-50">Anexe e baixe radiografias, exames laboratoriais e documentos pessoais.</p>
              </div>

              {/* Upload Form */}
              <form onSubmit={handleUploadDocument} className="p-4 rounded-md border grid grid-cols-1 md:grid-cols-3 gap-4 items-end" style={{ borderColor: 'var(--st-card-border)', backgroundColor: 'var(--st-content-bg)' }}>
                <div className="space-y-1">
                  <label className="text-xs font-semibold opacity-70">Arquivo *</label>
                  <div className="relative">
                    <input
                      type="file"
                      required
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setDocFile(e.target.files[0]);
                        }
                      }}
                      className="hidden"
                      id="doc-upload-input"
                    />
                    <label htmlFor="doc-upload-input" className="w-full flex items-center justify-between border rounded-md px-3 py-2 text-sm bg-[var(--st-card-bg)] cursor-pointer" style={{ borderColor: 'var(--st-card-border)' }}>
                      <span className="truncate max-w-[150px] font-mono text-xs opacity-60">
                        {docFile ? docFile.name : 'Selecionar...'}
                      </span>
                      <Upload size={14} className="opacity-50 shrink-0" />
                    </label>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold opacity-70">Tipo de Documento</label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-md border focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30 appearance-none bg-[var(--st-card-bg)]"
                    style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                  >
                    <option value="EXAME">Exame Clínico</option>
                    <option value="RADIOGRAFIA">Radiografia / Imagem</option>
                    <option value="DOCUMENTO_PESSOAL">Documento Pessoal</option>
                    <option value="OUTRO">Outro</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold opacity-70">Descrição (Opcional)</label>
                  <input
                    type="text"
                    placeholder="Ex: Hemograma completo"
                    value={docDescription}
                    onChange={(e) => setDocDescription(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-md border focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30 bg-[var(--st-card-bg)]"
                    style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                  />
                </div>

                <div className="md:col-span-3 flex justify-end">
                  <Button type="submit" variant="teal" disabled={docLoading || !docFile}>
                    {docLoading ? (
                      <span className="flex items-center gap-1">
                        <Loader2 className="animate-spin" size={14} />
                        Anexando...
                      </span>
                    ) : (
                      'Anexar Documento'
                    )}
                  </Button>
                </div>
              </form>

              {/* Documents List Table */}
              <div className="rounded-lg border overflow-hidden" style={{ borderColor: 'var(--st-card-border)' }}>
                {patient.documents.length === 0 ? (
                  <div className="text-center py-8 opacity-50 space-y-1">
                    <FolderOpen size={32} className="mx-auto opacity-30" />
                    <p className="text-sm font-medium">Nenhum documento anexado.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b text-[11px] uppercase tracking-wider font-semibold opacity-40" style={{ borderColor: 'var(--st-card-border)' }}>
                          <th className="py-2.5 px-4">Arquivo</th>
                          <th className="py-2.5 px-3">Tipo</th>
                          <th className="py-2.5 px-3">Descrição</th>
                          <th className="py-2.5 px-3">Enviado em</th>
                          <th className="py-2.5 px-4 text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="text-sm">
                        {patient.documents.map((d) => (
                          <tr key={d.id} className="border-b last:border-b-0 hover:bg-black/[0.01]" style={{ borderColor: 'var(--st-card-border)' }}>
                            <td className="py-3 px-4 font-medium" style={{ color: 'var(--st-header-color)' }}>
                              <span className="block truncate max-w-[200px]" title={d.fileName}>{d.fileName}</span>
                              <span className="block text-[10px] opacity-40">Por: {d.uploadedBy.name}</span>
                            </td>
                            <td className="py-3 px-3">
                              <span className="inline-block px-2 py-0.5 rounded text-[10px] bg-slate-100 text-slate-700 font-medium">
                                {getDocTypeLabel(d.fileType)}
                              </span>
                            </td>
                            <td className="py-3 px-3 opacity-60 text-xs max-w-[200px] truncate" title={d.description || ''}>
                              {d.description || '-'}
                            </td>
                            <td className="py-3 px-3 opacity-60 text-xs">
                              {formatDateTime(d.createdAt)}
                            </td>
                            <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                              <button
                                onClick={() => handleDownloadFile('document', d.id, d.fileName)}
                                className="p-1 rounded hover:bg-black/5 text-gray-500 hover:text-gray-800 transition-colors"
                                title="Baixar arquivo"
                              >
                                <Download size={14} />
                              </button>
                              <button
                                onClick={() => openDeleteDocModal(d.id)}
                                className="p-1 rounded hover:bg-black/5 text-red-500 hover:text-red-700 transition-colors"
                                title="Excluir documento"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* HISTORICAL ANAMNESES MODAL (DEDICATED VISUALIZATION & DOWNLOAD) */}
      {historyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div
            className="w-full max-w-lg rounded-lg border shadow-xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            style={{
              backgroundColor: 'var(--st-card-bg)',
              borderColor: 'var(--st-card-border)',
            }}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--st-card-border)' }}>
              <div className="flex items-center gap-2 text-[var(--st-primary)]">
                <History size={18} />
                <h3 className="font-semibold" style={{ color: 'var(--st-header-color)' }}>Histórico de Anamneses</h3>
              </div>
              <button
                onClick={() => setHistoryModalOpen(false)}
                className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/5 opacity-55 hover:opacity-100 transition-opacity"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[60vh] overflow-y-auto">
              <p className="text-xs opacity-50 leading-relaxed">
                Abaixo estão listadas as fichas de anamnese anteriores que foram substituídas por versões mais recentes.
              </p>

              <div className="space-y-3">
                {inactiveAnamneses.map((a) => (
                  <div
                    key={a.id}
                    className="p-3 border rounded-md flex items-center justify-between gap-4 bg-black/[0.01]"
                    style={{ borderColor: 'var(--st-card-border)' }}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate" style={{ color: 'var(--st-header-color)' }} title={a.fileName}>
                        {a.fileName}
                      </p>
                      <p className="text-[10px] opacity-40 mt-0.5">
                        Enviado por {a.uploadedBy.name} em {formatDateTime(a.createdAt)}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => handleDownloadFile('anamnese', a.id, a.fileName)}
                      className="flex items-center gap-1 text-[10px] h-auto py-1 px-2.5 shrink-0"
                    >
                      <FileDown size={12} />
                      Baixar
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t pt-3 pb-3 px-5 flex justify-end" style={{ borderColor: 'var(--st-card-border)' }}>
              <Button onClick={() => setHistoryModalOpen(false)}>
                Fechar
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE DOCUMENT CONFIRMATION MODAL */}
      {deleteDocModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div
            className="w-full max-w-sm rounded-lg border shadow-xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            style={{
              backgroundColor: 'var(--st-card-bg)',
              borderColor: 'var(--st-card-border)',
            }}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--st-card-border)' }}>
              <div className="flex items-center gap-2 text-red-500">
                <Trash2 size={18} />
                <h3 className="font-semibold" style={{ color: 'var(--st-header-color)' }}>Excluir Documento</h3>
              </div>
              <button
                onClick={() => setDeleteDocModalOpen(false)}
                className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/5 opacity-55 hover:opacity-100 transition-opacity"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-sm opacity-80 leading-relaxed">
                Tem certeza que deseja excluir permanentemente este documento? O arquivo físico também será removido do servidor.
              </p>

              <div className="border-t pt-4 mt-6 flex justify-end gap-2" style={{ borderColor: 'var(--st-card-border)' }}>
                <Button variant="outline" onClick={() => setDeleteDocModalOpen(false)}>
                  Cancelar
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleDeleteDocument}
                  disabled={deleteDocLoading}
                >
                  {deleteDocLoading ? (
                    <span className="flex items-center gap-1">
                      <Loader2 className="animate-spin" size={14} />
                      Excluindo...
                    </span>
                  ) : (
                    'Confirmar Exclusão'
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
