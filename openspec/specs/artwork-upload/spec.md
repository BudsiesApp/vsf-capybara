# artwork-upload Specification

## Purpose
Let customers supply photos and artwork for customized products, review the files they chose and submit only the files they intend to keep.

## Requirements

### Requirement: Familiar upload controls across layouts

The artwork field SHALL preserve its pre-migration appearance and interactions in Chrome, Firefox and Safari at desktop and phone widths on product creation pages, in Order History and in bulk order-item customization. This covers empty, uploading, completed, failed, restored and disabled states. The field SHALL show the prompt and browse button only while it has space and SHALL display no vendor credit link. Support on iOS starts at 16.4.

#### Scenario: Product creation
- **WHEN** a customer opens a creation page with room to add artwork
- **THEN** the field keeps the “Drag + Drop or” prompt, “Select File” button, existing frame, spacing, tile proportions, controls and status feedback
- **AND** single-photo fields show one column and multi-photo fields show three
- **AND** progress can start at “Uploading 0%” and long text can truncate on narrow phone tiles

#### Scenario: Order History
- **WHEN** the inline photo panel opens with room to add photos
- **THEN** the field retains the translated “Drag + Drop photos or” prompt, “Select Photos” button, dashed border and square tiles
- **AND** it keeps the reserved space for up to three permitted photos, using three columns in wide fields and two in narrow fields
- **AND** further permitted photos grow the field without clipping the controls or previews

#### Scenario: Bulk customization
- **WHEN** the customer customizes multiple order items with available photo slots
- **THEN** each upload area retains its minimum height of 7rem with the prompt and “Select File” button centered one above the other

#### Scenario: Last available slot
- **WHEN** a saved or new photo fills the last slot
- **THEN** the prompt and browse button disappear and return when space becomes available
- **AND** no vendor credit link appears in either state

#### Scenario: Disabled field
- **WHEN** a field is disabled
- **THEN** its disabled appearance remains visible and the customer cannot change the selection through the picker, drop area, paste or tile controls
- **AND** its photos are not dimmed or greyed, while their tile controls look disabled
- **AND** when the field holds photos, a screen reader gets their number, without the tiles’ file names or the disabled button

### Requirement: Accepted files and orientation

The field SHALL validate the incoming file before uploading and preserve the existing upload and preview rules. The per-file limit is 20 MB.

#### Scenario: JPEG and iPhone Photo Library
- **WHEN** a customer adds a JPEG within the limit, including a rotated photo or an iPhone Photo Library selection delivered as JPEG
- **THEN** the original bytes are uploaded and the preview shows the photo upright without distortion

#### Scenario: PNG and GIF
- **WHEN** a customer adds a PNG or GIF within the limit
- **THEN** a JPEG is uploaded and the tile shows a preview and the JPEG size
- **AND** transparent areas continue to appear black

#### Scenario: Conversion fails
- **WHEN** the browser opens an image that needs conversion but cannot produce the JPEG
- **THEN** the field shows an error and uploads nothing, instead of sending a blank picture or the unconverted file

#### Scenario: Original iPhone photo
- **WHEN** a customer supplies a HEIC or HEIF photo within the limit, including via “Options > Current” or “Choose File” on iPhone
- **THEN** a browser that can decode it shows an upright preview and uploads an upright JPEG
- **AND** a browser that cannot decode it uploads the original file without a preview

#### Scenario: PDF
- **WHEN** a customer adds a PDF within the limit
- **THEN** the original file is uploaded without an image preview

#### Scenario: Invalid selection
- **WHEN** a customer adds an unsupported file, including one with no reported type and an unsupported extension, or a file larger than 20 MB
- **THEN** the field shows an error without uploading the file, displaying a preview or adding it to the form value

### Requirement: Selection and drop limits

The field SHALL enforce the configured limit across saved photos, new uploads and pending selections. A single-photo field SHALL never hold two files. The layout reserve SHALL impose no additional limit.

#### Scenario: Picker selection exceeds remaining capacity
- **WHEN** a customer with one saved photo in a three-photo field selects four valid files in the picker
- **THEN** only the first two selected files upload, the saved photo remains and no extra warning appears

#### Scenario: Direct drop
- **WHEN** a customer drags files over an enabled upload area with space and drops them
- **THEN** the target highlights during the drag, clears the highlight on leave or drop and handles the drop once within its own limit
- **AND** a drop on a full field retains the existing field limit warning

#### Scenario: Page-wide drop
- **WHEN** files are dropped outside a field on a page that distributes files
- **THEN** the page assigns them in the existing field order, respecting remaining space, disabled fields and any one-per-field rule
- **AND** unassigned files trigger the existing single-field warning or multi-field notification with the remaining count

#### Scenario: Gallery image link
- **WHEN** the gallery supplies a photo from an image link to an eligible empty field
- **THEN** the photo follows the same validation, preview and upload rules as a chosen file and becomes part of that field’s value

### Requirement: Paste photos without disrupting text editing

Outside text editing, the page SHALL offer a pasted photo to every enabled upload field independently, applying each field’s usual file and capacity rules. A paste in a text field SHALL retain the browser’s ordinary editing behaviour and upload nothing.

#### Scenario: Several fields receive a photo
- **WHEN** a customer pastes a valid photo outside a text field on a page with two enabled uploaders with space and one disabled uploader
- **THEN** each enabled field uploads the photo once for its own product and the disabled field stays unchanged

#### Scenario: Filled single-photo field
- **WHEN** a photo is pasted while a single-photo field already contains a photo
- **THEN** the field can keep the existing photo or replace it with the pasted one, but never holds two

#### Scenario: Clipboard contains both text and an image
- **WHEN** a customer pastes into a text input, textarea or editable text area and the clipboard also includes an image file
- **THEN** normal paste proceeds and no artwork field uploads the image

### Requirement: Preserve the intended artwork selection

The field SHALL retain saved photos and successful additions until removed or replaced. It SHALL exclude cancelled, failed and removed files from saved customizations and orders.

#### Scenario: Restore an existing selection
- **WHEN** saved photos arrive on initial load, after a page reload or when reopening Order History after Cancel
- **THEN** the field shows the saved photos with their names and previews without uploading them again
- **AND** reopening after Cancel restores removed saved photos and discards unsaved additions

#### Scenario: Remove a saved photo after its preview fails
- **WHEN** the saved photo cannot be fetched for preview and the customer removes its tile
- **THEN** its ID leaves the form value and is excluded from submission

#### Scenario: Reset the field from the form
- **WHEN** the form reinitializes the field with its saved photos
- **THEN** the field shows the supplied selection without reporting the replaced entries as customer removals

#### Scenario: Drag or swipe an existing tile
- **WHEN** a customer drags a tile sideways or outside the list with a mouse, or presses a tile and swipes to scroll on touch
- **THEN** every photo stays selected in the same order and the field reports no removals

#### Scenario: Remove and replace
- **WHEN** a customer removes a saved or newly uploaded photo and chooses a replacement
- **THEN** its tile disappears, its slot becomes available and only the retained photos and successful replacement are included on submission

#### Scenario: Cancel during upload
- **WHEN** a customer cancels an upload
- **THEN** the tile disappears immediately, its slot becomes available and that upload no longer keeps the field busy
- **AND** a later response cannot add the file back or overwrite a replacement

#### Scenario: Retry a failure
- **WHEN** an upload fails and the customer retries successfully
- **THEN** the field shows the failure and retry control until retry starts and the successful file enters the selection exactly once

### Requirement: Continuous upload activity

The field SHALL report activity continuously while any new file is pending, including during preparation, conversion, queuing, transfer and retry. Pages that already block saving or submission during uploads SHALL continue to do so.

#### Scenario: Several files finish at different times
- **WHEN** one upload succeeds or fails while another is still pending on a form that blocks submission during uploads, including between processing steps
- **THEN** the form stays busy and cannot submit the partial selection
- **AND** once all have succeeded, failed, been removed or been cancelled, upload activity no longer prevents submission and ordinary validation still applies

### Requirement: Accessible selection

The field SHALL preserve keyboard access, accessible naming, validation feedback and focus restoration.

#### Scenario: Open the picker and receive validation feedback
- **WHEN** a customer tabs to the browse button and activates it with the keyboard
- **THEN** the file picker opens and the button exposes the supplied field title to a screen reader
- **AND** the current field error and invalid state are announced when present and cleared when resolved

#### Scenario: Remove the last photo
- **WHEN** the customer removes the last photo in an enabled field
- **THEN** focus returns to that field’s browse button

### Requirement: Independent fields and compatible callers

The shared field SHALL support server-rendered pages, multiple simultaneous instances and existing callers across brand themes without requiring them to understand uploader internals. Each brand SHALL be able to retain its current appearance without changes to its forms.

#### Scenario: Another brand selects its skin
- **WHEN** the current brand applies its skin to the shared field
- **THEN** the field uses that brand’s theme colours and button styling while keeping the same frame and tile layout

#### Scenario: Render and hydrate several fields
- **WHEN** the server renders a page containing multiple fields and the browser takes over
- **THEN** the page renders without uploader errors and each field uses its own product, upload destination, limits, photos and events
- **AND** leaving and revisiting the page does not duplicate drop or paste handlers or retain a previous field’s selection

#### Scenario: Direct artwork consumer
- **WHEN** a form supplies a product, upload URL, disabled state and a three-file limit and listens only for additions and removals
- **THEN** it receives the successful item with its storage ID and URL and receives the same ID on removal, without changes to its integration
