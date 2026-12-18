/**
 * The options of a call that sends `image` as the field `image` of a
 * `multipart/form-data` body, as the routes of the photo and of the logo
 * take it. The generated schema types a binary field as a string: the body
 * only satisfies the type, and `bodySerializer` makes the form.
 */
export const imageBody = (image: Blob) => ({
  body: { image: '' },
  bodySerializer: () => {
    const form = new FormData();
    form.set('image', image, image instanceof File ? image.name : 'image');
    return form;
  },
});
