FROM python:3.12-slim
RUN useradd --create-home --uid 1000 appuser
WORKDIR /home/appuser
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
USER appuser
ENV HOME=/home/appuser
RUN hf download Xenova/distilbert-base-uncased-finetuned-sst-2-english \
    config.json tokenizer.json onnx/model_quantized.onnx \
    --revision 0b6928efcb76139cae2c6881d49cda67fe119f42 \
    --local-dir model
COPY --chown=appuser:appuser app.py .
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "7860"]
