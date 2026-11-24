#!/usr/bin/env bash
# PreToolUse hook — blocks reads/listings of sensitive paths and IDE configs.
#
# Blocked directories: node_modules  .angular  .idea  .vscode
# Blocked extensions:  .pem .key .crt .cer .der .p12 .pfx .jks
#                      .keystore .truststore .properties
# Blocked files:       .env  .env.*  secrets.*  secret.*
# Always-blocked cmds: openssl  keytool
# Tools inspected:     Read  Bash  Glob  Grep

BLOCKED_DIRS_RE='(^|/)(node_modules|\.angular|\.idea|\.vscode)(/|$)'
BLOCKED_EXTS_RE='\.(pem|key|crt|cer|der|p12|pfx|jks|keystore|truststore|properties)$'
ALWAYS_BLOCKED_RE='\b(openssl|keytool)\b'
READ_CMDS_RE='^(cat|head|tail|less|more|grep|sed|awk|base64)$'
LIST_CMDS_RE='^(ls|find|tree|du|wc)$'

deny() {
    local reason="$1"
    jq -n --arg r "$reason" '{
        "continue": false,
        "stopReason": ("[security hook] " + $r),
        "hookSpecificOutput": {
            "hookEventName": "PreToolUse",
            "permissionDecision": "deny",
            "permissionDecisionReason": $r
        }
    }'
    exit 0
}

path_blocked() {
    local p="$1"
    [[ -z "$p" ]] && return 1
    echo "$p" | grep -qE "$BLOCKED_DIRS_RE"  && return 0
    echo "$p" | grep -qiE "$BLOCKED_EXTS_RE" && return 0
    local base; base=$(basename "$p")
    [[ "$base" == ".env" || "$base" == .env.* ]] && return 0
    [[ "$base" == secrets.* || "$base" == secret.* ]] && return 0
    return 1
}

INPUT=$(cat)
TOOL=$(printf '%s' "$INPUT" | jq -r '.tool_name // ""')

case "$TOOL" in
  Read)
    fp=$(printf '%s' "$INPUT" | jq -r '.tool_input.file_path // ""')
    path_blocked "$fp" && deny "Read blocked: sensitive path — '$fp'"
    ;;

  Bash)
    cmd=$(printf '%s' "$INPUT" | jq -r '.tool_input.command // ""')
    echo "$cmd" | grep -qE "$ALWAYS_BLOCKED_RE" && deny "Bash blocked: sensitive command"

    prog=$(echo "$cmd" | awk '{print $1}' | sed 's|.*/||')

    if echo "$prog" | grep -qE "$READ_CMDS_RE" || echo "$prog" | grep -qE "$LIST_CMDS_RE"; then
        echo "$cmd" | grep -qE '(node_modules|\.angular|\.idea|\.vscode)' \
            && deny "Bash blocked: '$prog' references blocked directory"
        if echo "$prog" | grep -qE "$READ_CMDS_RE"; then
            echo "$cmd" | grep -qiE "$BLOCKED_EXTS_RE" \
                && deny "Bash blocked: '$prog' references blocked file type"
            echo "$cmd" | grep -qE '(^|\s|/|")\.env(\.|"|\s|$)' \
                && deny "Bash blocked: '$prog' references .env file"
            echo "$cmd" | grep -qE '(^|\s|/|")(secrets?\.)' \
                && deny "Bash blocked: '$prog' references secrets file"
        fi
    fi
    ;;

  Glob)
    pat=$(printf '%s' "$INPUT" | jq -r '.tool_input.pattern // ""')
    echo "$pat" | grep -qE '(node_modules|\.angular|\.idea|\.vscode)' \
        && deny "Glob blocked: pattern references blocked directory"
    ;;

  Grep)
    paths=$(printf '%s' "$INPUT" | jq -r '
        [(.tool_input.path // empty),
         (if .tool_input.paths then .tool_input.paths[] else empty end)]
        | .[]' 2>/dev/null || true)
    while IFS= read -r p; do
        [[ -z "$p" ]] && continue
        path_blocked "$p" && deny "Grep blocked: sensitive path — '$p'"
    done <<< "$paths"
    ;;
esac

exit 0
