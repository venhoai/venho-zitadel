package templates

import (
	"os"
	"strings"
	"testing"

	"github.com/k3a/html2text"
)

// VEN-4194: a code in a message text stands alone, large and centred in the
// HTML and on its own line in the plain text.
func renderMail(t *testing.T, text string) string {
	t.Helper()
	tmpl, err := os.ReadFile("../static/templates/template.html")
	if err != nil {
		t.Fatal(err)
	}
	out, err := GetParsedTemplate(string(tmpl), TemplateData{Text: text, FontFamily: "Arial", FontColor: "#000"})
	if err != nil {
		t.Fatal(err)
	}
	return out
}

func TestCodeParagraphStandsAlone(t *testing.T) {
	html := renderMail(t, "Enter this code in Venho:\n\n**123456**\n\nOr use the button.")

	idx := strings.Index(html, ">123456</div>")
	if idx < 0 {
		t.Fatalf("code is not alone in its own element")
	}
	open := strings.LastIndex(html[:idx], "<div")
	style := html[open:idx]
	if !strings.Contains(style, "font-size:36px") || !strings.Contains(style, "text-align:center") {
		t.Errorf("code element is not large and centred: %s", style)
	}
	if strings.Contains(html, "**") {
		t.Errorf("markers leaked into the mail")
	}

	var found bool
	for _, line := range strings.Split(html2text.HTML2Text(html), "\n") {
		if strings.TrimSpace(line) == "123456" {
			found = true
		}
	}
	if !found {
		t.Errorf("code is not on its own line in the plain text:\n%s", html2text.HTML2Text(html))
	}
}

func TestPlainParagraphsStayText(t *testing.T) {
	blocks := TemplateData{Text: "Hello\n\nthere"}.TextBlocks()
	if len(blocks) != 2 || blocks[0].IsCode || blocks[1].IsCode {
		t.Fatalf("unexpected blocks: %+v", blocks)
	}
}
