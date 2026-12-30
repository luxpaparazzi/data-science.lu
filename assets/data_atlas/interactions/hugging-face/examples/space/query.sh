base_url="http://127.0.0.1:7860"
curl --fail --silent --show-error "$base_url/sentiment" \
    --header "Content-Type: application/json" \
    --data '{"text":"The film was good."}'
