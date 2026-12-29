# Social inbox

The inbox lists events automations have already stored. Sentiment and suggested replies are calculated in this app. Assignment and internal notes are stored here. A reply to Facebook or Instagram is attempted only with the channel's existing comment method, and a failure is saved as not delivered. X is not contacted. A live pull of every comment still needs each network to approve its own API.

A live pull of comments that never arrived as an automation event still needs each network's own approval.

## Meta (Facebook Pages and Instagram)

Already used for comment automations when those features are turned on:

- Facebook: `pages_manage_engagement`, `pages_read_engagement`, and for private replies `pages_manage_metadata` and `pages_messaging`
- Instagram: `instagram_manage_comments`, and for private replies `instagram_manage_messages`

A full inbox also needs a read of historical comments, not only webhook events for posts that have an automation. That means the Page or Instagram professional account must grant those scopes at connect time, Meta must approve the app for them, and the app must subscribe the page to comment webhooks. Without that approval, Mejora Social cannot list comments that never arrived as an automation event.

## X

The X provider can publish a reply on a thread it created. It does not receive mention or reply webhooks, and it does not request the read scopes a reply inbox needs. X would have to approve read access for mentions and conversation replies, and the provider would need a new sync or webhook method. Until then, X replies are not listed.

## What is intentionally not included

No screen invents comments, likes, or messages. Google Ads and Meta Ads are not part of this change.
