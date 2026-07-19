# ADR 011: Botão de QR Code para Check-in na Fila de Atendimento

## Status
**Aceito** (Alinhado com a necessidade de check-in facilitado para recepção/sala de espera).

## Contexto
O fluxo de check-in do paciente na clínica opera em três canais (conforme o ADR 010): aproximação (geofencing), leitura de QR Code físico e check-in manual pela recepção.
Para simplificar o trabalho da recepção e permitir que os pacientes façam check-in diretamente olhando para um monitor/tablet na recepção ou quando solicitado, surgiu a necessidade de exibir dinamicamente o QR Code de check-in diretamente no painel web administrativo, na tela de Fila de Atendimento.
O QR Code deve carregar a string estática no formato: `smiletech-checkin:{clinicId}`.

## Decisão
Decidimos implementar a exibição do QR Code de check-in na Fila de Atendimento através das seguintes abordagens:

1. **Geração no Frontend (React 19)**:
   - Dado que o frontend já possui todas as informações necessárias na mão (o ID da clínica ativa está salvo localmente no objeto do usuário logado em `localStorage`), geraremos o QR Code inteiramente no lado do cliente.
   - Isso elimina requisições desnecessárias ao backend e evita acoplamento de processamento de imagens/geração de QR Code no servidor NestJS.
   - Usaremos a biblioteca leve `qrcode.react` (especificamente `<QRCodeSVG>`) para renderizar de forma escalável e nativa no DOM.

2. **Posicionamento na Fila de Atendimento (Header)**:
   - O botão para exibição será posicionado no header da página "Fila de Atendimento" (canto superior direito), ao lado do botão de recarga (Atualizar).
   - O botão utilizará o ícone `QrCode` do `lucide-react`.

3. **Exibição via Modal interativo**:
   - Ao clicar no botão, um Modal será aberto com:
     - O QR Code gerado em tamanho ideal (200x200px) com contraste adequado.
     - O nome da clínica ativa destacado.
     - Instruções simples para o paciente (ex: "Abra o aplicativo SmileTech no seu celular e escaneie este QR Code para confirmar sua presença").
      - Um botão para fechar o modal.
      - Layout totalmente responsivo e aderente ao tema claro/escuro.

4. **Recurso de Impressão via Pop-up Isolado**:
   - Para permitir que as clínicas imprimam e fixem o QR Code no balcão da recepção, adicionamos um botão "Imprimir" no rodapé do Modal.
   - Esse botão abre uma janela pop-up (`window.open`) temporária contendo um layout HTML/CSS limpo e formatado especificamente para impressão. A janela copia o SVG gerado no frontend e dispara o diálogo de impressão (`window.print()`), fechando-se automaticamente após o início da impressão.
   - Essa abordagem evita a poluição de folhas de estilo globais do painel web com regras de `@media print`.

## Consequências

### Pontos Positivos
- **Desempenho**: Geração instantânea sem latência de rede.
- **Simplicidade de Infraestrutura**: Zero endpoints extras no backend.
- **Melhoria da Experiência do Paciente**: Alternativa imediata ao check-in presencial caso o GPS falhe.

### Pontos Negativos / Desafios
- **Dependência de JS**: Depende da execução correta do JavaScript no navegador do staff para renderização.
