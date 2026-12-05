class Workcontext < Formula
  desc "Local, human-reviewed coding task handoffs"
  homepage "https://workcontext.me"
  url "https://registry.npmjs.org/@marowa-labs/workcontext/-/workcontext-0.1.0.tgz"
  sha256 "7c65ad18b6b697837925e73f92ba610c9b6b119ef6b0fb554e68c313a3e61ce8"
  license "MIT"

  depends_on "node"

  def install
    system "npm", "install", *std_npm_args
    bin.install_symlink libexec.glob("bin/*")
  end

  test do
    assert_match version.to_s, shell_output("#{bin}/workcontext --version")
  end
end
