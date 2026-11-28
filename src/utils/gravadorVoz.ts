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

declare global {
  interface Window {
    SpeechRecognition?: any;
    webkitSpeechRecognition?: any;
  }
}

/**
 * Utilitário Universal de Transcrição por Voz (Arquitetura Híbrida Resiliente):
 * 1. Dispara reconhecimento em tempo real (SpeechRecognition) para feedback instantâneo.
 * 2. Paralelamente grava os dados de áudio com MediaRecorder (HTML5 universal).
 * 3. Ao finalizar, se a transcrição em tempo real capturou o texto, utiliza-o de imediato.
 * 4. Se a API nativa falhar ou ficar vazia, envia o áudio gravado para o backend (Gemini Multimodal).
 */
export function iniciarCapturaVozUniversal(opcoes: OpcoesGravacaoVoz): SessaoGravacao {
  let ativo = true;
  let textoCapturadoTempoReal = '';
  let recognitionInstance: any = null;
  let mediaRecorderInstance: MediaRecorder | null = null;
  let audioStreamInstance: MediaStream | null = null;
  const audioChunks: BlobPart[] = [];

  const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;

  // 1. Tenta inicializar o microfone via MediaStream para garantir gravação real
  if (navigator.mediaDevices?.getUserMedia) {
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((stream) => {
        if (!ativo) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        audioStreamInstance = stream;
        opcoes.aoIniciar?.();

        try {
          const mimePreferido = MediaRecorder.isTypeSupported('audio/webm')
            ? 'audio/webm'
            : MediaRecorder.isTypeSupported('audio/mp4')
            ? 'audio/mp4'
            : '';

          const recorder = mimePreferido
            ? new MediaRecorder(stream, { mimeType: mimePreferido })
            : new MediaRecorder(stream);

          mediaRecorderInstance = recorder;

          recorder.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) {
              audioChunks.push(e.data);
            }
          };

          recorder.onstop = async () => {
            stream.getTracks().forEach((t) => t.stop());

            // Se a Web Speech já capturou a frase com sucesso, entrega direto
            if (textoCapturadoTempoReal.trim()) {
              opcoes.aoConcluir(textoCapturadoTempoReal.trim());
              return;
            }

            // Fallback: se a Web Speech não capturou, envia o áudio ao Gemini
            if (audioChunks.length > 0) {
              opcoes.aoProgresso?.('Processando transcrição com inteligência artificial...');
              try {
                const blobAudio = new Blob(audioChunks, { type: recorder.mimeType || 'audio/webm' });
                const textoTranscrito = await ApiService.transcreverAudio(blobAudio);
                if (textoTranscrito && textoTranscrito.trim()) {
                  opcoes.aoConcluir(textoTranscrito.trim());
                } else {
                  opcoes.aoErro?.('Nenhuma fala foi identificada no áudio. Fale mais próximo ao microfone.');
                }
              } catch (err) {
                console.warn('Erro ao transcrever via Gemini:', err);
                opcoes.aoErro?.('Falha ao processar o áudio gravado.');
              }
            } else {
              opcoes.aoErro?.('Áudio muito curto ou vazio.');
            }
          };

          recorder.start(250); // grava em fatias a cada 250ms
        } catch (errRec) {
          console.warn('MediaRecorder não pôde ser inicializado:', errRec);
        }
      })
      .catch((err) => {
        console.warn('Acesso ao microfone não concedido:', err);
        opcoes.aoErro?.('Permissão de microfone negada. Permita o uso do microfone no seu navegador.');
      });
  }

  // 2. Dispara SpeechRecognition em paralelo para feedback de texto enquanto fala
  if (SpeechRecognitionClass) {
    try {
      const recognition = new SpeechRecognitionClass();
      recognition.lang = 'pt-BR';
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        if (ativo) opcoes.aoIniciar?.();
      };

      recognition.onresult = (evento: any) => {
        let textoParcial = '';
        for (let i = evento.resultIndex; i < evento.results.length; i++) {
          const resultado = evento.results[i];
          const texto = resultado[0]?.transcript || '';
          if (resultado.isFinal) {
            textoCapturadoTempoReal += (textoCapturadoTempoReal ? ' ' : '') + texto;
          } else {
            textoParcial += texto;
          }
        }
        const exibicao = textoCapturadoTempoReal || textoParcial;
        if (exibicao) {
          opcoes.aoProgresso?.(exibicao);
        }
      };

      recognition.onerror = (e: any) => {
        console.warn('SpeechRecognition aviso:', e?.error);
      };

      recognition.onend = () => {
        // Se a fala foi finalizada naturalmente pelo silêncio
        if (ativo && textoCapturadoTempoReal.trim()) {
          ativo = false;
          finalizarSessao();
        }
      };

      recognitionInstance = recognition;
      recognition.start();
    } catch (err) {
      console.warn('Web Speech API indisponível, MediaRecorder assumirá o controle:', err);
    }
  }

  function finalizarSessao() {
    ativo = false;
    if (recognitionInstance) {
      try {
        recognitionInstance.stop();
      } catch {}
    }
    if (mediaRecorderInstance && mediaRecorderInstance.state !== 'inactive') {
      try {
        mediaRecorderInstance.stop();
      } catch {}
    } else if (audioStreamInstance) {
      audioStreamInstance.getTracks().forEach((t) => t.stop());
    }
  }

  return {
    parar: () => {
      finalizarSessao();
    },
    estaGravando: () => ativo,
  };
}
