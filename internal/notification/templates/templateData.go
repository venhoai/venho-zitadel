package templates

import (
	"fmt"
	"strings"

	"github.com/zitadel/zitadel/internal/domain"
	"github.com/zitadel/zitadel/internal/i18n"
)

const (
	DefaultFontFamily      = "-apple-system, BlinkMacSystemFont, Segoe UI, Lato, Arial, Helvetica, sans-serif"
	DefaultFontColor       = "#22292f"
	DefaultBackgroundColor = "#fafafa"
	DefaultPrimaryColor    = "#5282C1"
)

type TemplateData struct {
	Title           string `json:"title,omitempty"`
	PreHeader       string `json:"preHeader,omitempty"`
	Subject         string `json:"subject,omitempty"`
	Greeting        string `json:"greeting,omitempty"`
	Text            string `json:"text,omitempty"`
	URL             string `json:"url,omitempty"`
	ButtonText      string `json:"buttonText,omitempty"`
	PrimaryColor    string `json:"primaryColor,omitempty"`
	BackgroundColor string `json:"backgroundColor,omitempty"`
	FontColor       string `json:"fontColor,omitempty"`
	LogoURL         string `json:"logoUrl,omitempty"`
	FontURL         string `json:"fontUrl,omitempty"`
	FontFaceFamily  string `json:"fontFaceFamily,omitempty"`
	FontFamily      string `json:"fontFamily,omitempty"`

	IncludeFooter bool   `json:"includeFooter,omitempty"`
	FooterText    string `json:"footerText,omitempty"`
}

func (data *TemplateData) Translate(translator *i18n.Translator, msgType string, args map[string]interface{}, langs ...string) {
	data.Title = translator.Localize(fmt.Sprintf("%s.%s", msgType, domain.MessageTitle), args, langs...)
	data.PreHeader = translator.Localize(fmt.Sprintf("%s.%s", msgType, domain.MessagePreHeader), args, langs...)
	data.Subject = translator.Localize(fmt.Sprintf("%s.%s", msgType, domain.MessageSubject), args, langs...)
	data.Greeting = translator.Localize(fmt.Sprintf("%s.%s", msgType, domain.MessageGreeting), args, langs...)
	data.Text = translator.Localize(fmt.Sprintf("%s.%s", msgType, domain.MessageText), args, langs...)
	data.ButtonText = translator.Localize(fmt.Sprintf("%s.%s", msgType, domain.MessageButtonText), args, langs...)
	// Footer text is neither included in i18n files nor defaults.yaml
	footerText := fmt.Sprintf("%s.%s", msgType, domain.MessageFooterText)
	data.FooterText = translator.Localize(footerText, args, langs...)
	// translator returns the id of the string to be translated if no translation is found for that id
	// we'll include the footer if we have a custom non-empty string and if the string doesn't include the
	// id of the string that could not be translated example InitCode.Footer
	data.IncludeFooter = len(data.FooterText) > 0 && data.FooterText != footerText
}

// TextBlock is one paragraph of a message text. IsCode marks a code the
// person types in, drawn large and centred on its own line.
type TextBlock struct {
	Text   string
	IsCode bool
}

// TextBlocks splits the message text into paragraphs (blank-line separated).
// A paragraph written as **code** (the whole paragraph wrapped in double
// asterisks, e.g. **{{.Code}}**) is a code block; the markers are dropped.
// This is the one layout rule for codes in every mail (VEN-4194): the HTML
// draws the block large and centred, and the plain-text rendering (html2text)
// puts it on its own line because each block is its own element.
func (data TemplateData) TextBlocks() []TextBlock {
	var blocks []TextBlock
	for _, para := range strings.Split(strings.ReplaceAll(data.Text, "\r\n", "\n"), "\n\n") {
		para = strings.TrimSpace(para)
		if para == "" {
			continue
		}
		if len(para) > 4 && strings.HasPrefix(para, "**") && strings.HasSuffix(para, "**") {
			blocks = append(blocks, TextBlock{Text: strings.TrimSpace(para[2 : len(para)-2]), IsCode: true})
			continue
		}
		blocks = append(blocks, TextBlock{Text: para})
	}
	return blocks
}
