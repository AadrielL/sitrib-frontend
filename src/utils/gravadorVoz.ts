import { ApiService } from '../services/api';

export interface OpcoesGravacaoVoz {
  aoIniciar?: () => void;
  aoProgresso?: (textoParcial: string) => void;
  aoConcluir: (textoFinal: string) => void;
  aoErro?: (erroMsg: string) => void;
}

export interface SessaoGravacao {
  parar: () => void;
  estaGravando: () => boolean;
}

// Declaração de tipos para SpeechRecognition nativo
declare global {
  interface Window {
    SpeechRecognition?: any;
    webkitSpeechRecognition?: any;
  }
}

/**
 * Utilitário Universal de Transcrição por Voz:
 * Compatível com Desktop, Android, iPhone (iOS Safari), Chrome, Edge, Safari e Firefox.
 * 
 * - Camada 1: Web Speech API nativa (tempo real em pt-BR).
 * - Camada 2 (Fallback): MediaRecorder HTML5 + Transcrição Multimodal Gemini no Backend.
 */
export function iniciarCapturaVozUniversal(opcoes: OpcoesGravacaoVoz): SessaoGravacao {
  let ativo = true;
  let recognitionInstance: any = null;
  let mediaRecorderInstance: MediaRecorder | null = null;
  let audioStreamInstance: MediaStream | null = null;

  const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;

  // TENTA CAMADA 1: Web Speech API (suportada em Chrome, Edge, Safari iOS 14.5+)
  if (SpeechRecognitionClass) {
    try {
      const recognition = new SpeechRecognitionClass();
      recognition.lang = 'pt-BR';
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      let transcricaoFinal = '';

      recognition.onstart = () => {
        if (ativo) opcoes.aoIniciar?.();
      };

      recognition.onresult = (evento: any) => {
        let textoParcial = '';
        for (let i = evento.resultIndex; i < evento.results.length; i++) {
          const resultado = evento.results[i];
          const texto = resultado[0]?.transcript || '';
          if (resultado.isFinal) {
            transcricaoFinal += (transcricaoFinal ? ' ' : '') + texto;
          } else {
            textoParcial += texto;
          }
        }
        const exibicao = transcricaoFinal || textoParcial;
        if (exibicao) {
          opcoes.aoProgresso?.(exibicao);
        }
      };

      recognition.onerror = (e: any) => {
        console.warn('SpeechRecognition erro/fallback:', e?.error);
        // Se for erro de permissão ou cancelamento
        if (e?.error === 'not-allowed') {
          ativo = false;
          opcoes.aoErro?.('Permissão de microfone negada. Permita o acesso ao microfone no navegador.');
          return;
        }
        // Se não conseguir, tenta fallback para MediaRecorder
        if (ativo && !transcricaoFinal) {
          iniciarFallbackMediaRecorder(opcoes);
        }
      };

      recognition.onend = () => {
        if (ativo && transcricaoFinal) {
          ativo = false;
          opcoes.aoConcluir(transcricaoFinal.trim());
        }
      };

      recognitionInstance = recognition;
      recognition.start();

      return {
        parar: () => {
          ativo = false;
          if (recognitionInstance) {
            try {
              recognitionInstance.stop();
            } catch {}
          }
          if (transcricaoFinal) {
            opcoes.aoConcluir(transcricaoFinal.trim());
          }
        },
        estaGravando: () => ativo,
      };
    } catch (err) {
      console.warn('Erro ao inicializar Web Speech, usando fallback:', err);
    }
  }

  // CAMADA 2 (Fallback Universal): MediaRecorder HTML5 com transcrição via Gemini
  return iniciarFallbackMediaRecorder(opcoes);

  function iniciarFallbackMediaRecorder(opts: OpcoesGravacaoVoz): SessaoGravacao {
    if (!navigator.mediaDevices?.getUserMedia) {
      opts.aoErro?.('Seu navegador não possui suporte a gravação de áudio.');
      return { parar: () => {}, estaGravando: () => false };
    }

    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((stream) => {
        if (!ativo) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        audioStreamInstance = stream;
        opts.aoIniciar?.();

        const chunks: BlobPart[] = [];
        const mimeTypePreferido = MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';

        const recorder = mimeTypePreferido
          ? new MediaRecorder(stream, { mimeType: mimeTypePreferido })
          : new MediaRecorder(stream);

        mediaRecorderInstance = recorder;

        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };

        recorder.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          opts.aoProgresso?.('Transcrevendo áudio com inteligência artificial...');
          try {
            const blobAudio = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
            const texto = await ApiService.transcreverAudio(blobAudio);
            if (texto) {
              opts.aoConcluir(texto);
            } else {
              opts.aoErro?.('Não foi possível identificar a voz no áudio gravado.');
            }
          } catch (err) {
            opts.aoErro?.('Falha ao processar o áudio gravado.');
          }
        };

        recorder.start();
      })
      .catch((err) => {
        console.error('Falha ao obter microfone:', err);
        opts.aoErro?.('Não foi possível acessar o microfone. Verifique as permissões do seu aparelho.');
      });

    return {
      parar: () => {
        ativo = false;
        if (mediaRecorderInstance && mediaRecorderInstance.state !== 'inactive') {
          try {
            mediaRecorderInstance.stop();
          } catch {}
        }
        if (audioStreamInstance) {
          audioStreamInstance.getTracks().forEach((t) => t.stop());
        }
      },
      estaGravando: () => ativo,
    };
  }
}
