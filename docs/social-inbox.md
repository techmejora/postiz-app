# Social inbox

Mejora Social does not ship a live social inbox in this change. The Inbox screen lists comment and message events that automations have already stored. If no automation has run, the list is empty. Those rows are real records. They are not sample data.

A live inbox that reads comments and replies from the networks needs permissions this install does not request for a general comment browser.

## Meta (Facebook Pages and Instagram)

Already used for comment automations when those features are turned on:

- Facebook: `pages_manage_engagement`, `pages_read_engagement`, and for private replies `pages_manage_metadata` and `pages_messaging`
- Instagram: `instagram_manage_comments`, and for private replies `instagram_manage_messages`

A full inbox also needs a read of historical comments, not only webhook events for posts that have an automation. That means the Page or Instagram professional account must grant those scopes at connect time, Meta must approve the app for them, and the app must subscribe the page to comment webhooks. Without that approval, Mejora Social cannot list comments that never arrived as an automation event.

## X

The X provider can publish a reply on a thread it created. It does not receive mention or reply webhooks, and it does not request the read scopes a reply inbox needs. X would have to approve read access for mentions and conversation replies, and the provider would need a new sync or webhook method. Until then, X replies are not listed.

## What is intentionally not included

No screen invents comments, likes, or messages. Google Ads and Meta Ads are not part of this change.
